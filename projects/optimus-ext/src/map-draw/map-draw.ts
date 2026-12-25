import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import type { LngLat } from 'optimus-ext/geo';
import {
  OX_MAP,
  type MapSlot,
  drawingId,
  injectDrawing,
  injectThemeVersion,
  removeDrawing,
  resolveCssColor,
  syncLayer,
  syncSource,
} from 'optimus-ext/maplibre';
import type { Feature, FeatureCollection } from 'geojson';
import type { ExpressionSpecification, Map as MapLibreMap, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import {
  type DrawFeature,
  type DrawHandle,
  type DrawHistory,
  type DrawMode,
  type DrawShape,
  NO_DRAW_HISTORY,
  buildFeature,
  complete,
  dragHandle,
  drawHistory,
  finishesAlone,
  freshId,
  handlesOf,
  removeVertex,
  renderDraft,
  renderFeatures,
  renderHandles,
  snapPoint,
  snapTargetsOf,
  translate,
} from './map-draw-model';

/** What an edit did to a shape. */
export type DrawEditAction = 'move' | 'vertex' | 'insert' | 'delete-vertex' | 'resize';

/** A shape the user changed. */
export interface DrawEdit {
  readonly feature: DrawFeature;
  readonly action: DrawEditAction;
}

/** A click that follows a drag this soon (ms) is the drag's end, not a new point. */
const DRAG_CLICK_MS = 300;
/** A press this near (px) a point of the shape in progress is on it. */
const NEAR_PX = 10;
/** A press this near (px) a grip or a shape is on it. */
const HIT_PX = 6;
const ACTIONS: Readonly<Record<DrawHandle['kind'], DrawEditAction>> = { vertex: 'vertex', midpoint: 'insert', center: 'move', edge: 'resize' };

/** A key pressed while typing is not the map's. */
function typing(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return !!element && (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) || element.isContentEditable);
}

/**
 * Draws and edits shapes on the map: points, lines, areas, circles and rectangles. `mode` says what
 * a click does: a drawing mode adds points to the shape in progress (Enter, a double click or a
 * click on its last point finishes it; a circle takes a centre and a point on its edge, a rectangle
 * two corners), `select` picks a shape and shows its grips (drag a vertex, drag the middle of a
 * side to add one, right click a vertex to remove it, drag the shape to move it, drag a circle's
 * edge to resize it). Backspace takes the last point of the shape in progress, or deletes the
 * selected shape; Escape cancels or deselects; Ctrl+Z and Ctrl+Shift+Z undo and redo. New points
 * snap to the vertices and sides of `snapTo` and of your other shapes. The shapes are `features`,
 * two-way GeoJSON with an `id`, so they can be saved or kept in a URL. Put it inside `ox-map`.
 *
 * ```html
 * <ox-map [basemap]="style"><ox-map-draw [(features)]="shapes" [(mode)]="mode" [(selected)]="id" /></ox-map>
 * ```
 */
@Component({ selector: 'ox-map-draw', template: '', changeDetection: ChangeDetectionStrategy.OnPush, host: { style: 'display: none' } })
export class OxMapDraw {
  /** The id of its sources on the MapLibre map; the layers are `<id>-fill`, `-line`, `-point`, `-draft-*` and `-handles`. */
  readonly layerId = input(drawingId('draw'));
  /** The shapes; two-way. A shape of your own needs an `id` and a `properties.shape`. */
  readonly features = model<readonly DrawFeature[]>([]);
  /** What a click does: `off`, `select` (edit shapes), or draw a `point`, `line`, `polygon`, `circle` or `rectangle`; two-way. */
  readonly mode = model<DrawMode>('select');
  /** The id of the selected shape, `null` for none; two-way. */
  readonly selected = model<string | null>(null);
  /** Any CSS colour, tokens too; a shape's own `properties.color` wins. */
  readonly color = input('var(--p-primary-color)');
  /** Other features whose vertices and sides a new point snaps to (a parcel layer, roads). */
  readonly snapTo = input<FeatureCollection | readonly Feature[] | null>(null);
  /** How near (px) a point has to be to snap; `0` turns snapping off. */
  readonly snapRadius = input(10);
  /** Goes back to `select` after each finished shape. */
  readonly once = input(false, { transform: booleanAttribute });
  /** Takes clicks, drags and keys. `false` only shows the shapes. */
  readonly active = input(true, { transform: booleanAttribute });
  /** Keys work anywhere on the page, not only on the focused map. */
  readonly globalKeys = input(false, { transform: booleanAttribute });
  /** Its place among what is drawn: the shapes; the grips are always on top. */
  readonly slot = input<MapSlot>('areas');
  /** Its place in the slot: lower is further down. */
  readonly rank = input(30);

  /** A shape was drawn. */
  readonly onDraw = output<DrawFeature>();
  /** A shape was changed: moved, a vertex moved, added or removed, a circle resized. */
  readonly onEdit = output<DrawEdit>();
  /** A shape was deleted. */
  readonly onDelete = output<DrawFeature>();

  /** The points of the shape in progress. */
  readonly draft = signal<readonly LngLat[]>([]);
  /** Whether there is something to undo. */
  readonly canUndo = computed(() => this.history().past.length > 0 || this.draft().length > 0);
  /** Whether there is something to redo. */
  readonly canRedo = computed(() => this.history().future.length > 0);

  private readonly ref = inject(OX_MAP);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly theme = injectThemeVersion();
  private readonly history = signal<DrawHistory>(NO_DRAW_HISTORY);
  private readonly live = signal<LngLat | null>(null);
  private readonly drag = signal<{ readonly feature: DrawFeature; readonly handle: DrawHandle; readonly at: LngLat; readonly moved: boolean } | null>(null);
  private readonly moving = signal<{ readonly feature: DrawFeature; readonly from: LngLat; readonly by: LngLat } | null>(null);
  /** What this component last wrote: a different list is the page's own and starts the history over. */
  private readonly known = signal<readonly DrawFeature[]>([]);

  /** The shapes as shown: with the one being dragged or moved where it is now. */
  private readonly shown = computed(() => {
    const drag = this.drag();
    const moving = this.moving();
    return this.features().map((feature) => {
      if (drag && feature.id === drag.feature.id) return dragHandle(drag.feature, drag.handle, drag.at);
      if (moving && feature.id === moving.feature.id) return translate(moving.feature, moving.by);
      return feature;
    });
  });
  private readonly current = computed(() => this.shown().find((feature) => feature.id === this.selected()) ?? null);
  private readonly shape = computed<DrawShape | null>(() => {
    const mode = this.mode();
    return mode === 'off' || mode === 'select' ? null : mode;
  });

  constructor() {
    effect(() => {
      const features = this.features();
      untracked(() => {
        if (features !== this.known()) {
          this.known.set(features);
          this.history.set(NO_DRAW_HISTORY);
        }
        const selected = this.selected();
        if (selected !== null && !features.some((feature) => feature.id === selected)) this.selected.set(null);
      });
    });
    effect(() => {
      this.mode();
      untracked(() => this.cancel());
    });
    this.draw();
    effect((onCleanup) => {
      const map = this.ref.map();
      if (!map || !this.active()) return;
      untracked(() => onCleanup(this.listen(map)));
    });
  }

  // ── What can be done ──

  private set(features: readonly DrawFeature[]): void {
    this.known.set(features);
    this.features.set(features);
  }

  /** Puts `next` in place of the shapes, one step on the undo stack. */
  private commit(next: readonly DrawFeature[]): void {
    const done = drawHistory.commit(this.history(), this.features(), next);
    this.history.set(done.state);
    this.set(done.present);
  }

  /** Adds a point to the shape in progress, and finishes it when it is a shape that needs no more. */
  add(at: LngLat): void {
    const shape = this.shape();
    if (!shape) return;
    this.draft.update((points) => [...points, at]);
    if (finishesAlone(shape, this.draft())) this.finish();
  }

  /** Finishes the shape in progress, when it has enough points. */
  finish(): void {
    const shape = this.shape();
    const points = this.draft();
    if (!shape || !complete(shape, points)) return;
    const feature = buildFeature(shape, freshId(this.features()), points);
    this.draft.set([]);
    this.live.set(null);
    this.commit([...this.features(), feature]);
    this.selected.set(feature.id);
    this.onDraw.emit(feature);
    if (this.once()) this.mode.set('select');
  }

  /** Drops the shape in progress. */
  cancel(): void {
    this.draft.set([]);
    this.live.set(null);
  }

  /** Deletes a shape (the selected one by default); `false` when there is none. */
  delete(id: string | null = this.selected()): boolean {
    const feature = this.features().find((one) => one.id === id);
    if (!feature) return false;
    this.commit(this.features().filter((one) => one !== feature));
    if (this.selected() === feature.id) this.selected.set(null);
    this.onDelete.emit(feature);
    return true;
  }

  /** Takes the last point of the shape in progress back, else undoes the last change. */
  undo(): void {
    if (this.draft().length) {
      this.draft.update((points) => points.slice(0, -1));
      return;
    }
    this.step(drawHistory.undo(this.history(), this.features()));
  }

  redo(): void {
    this.step(drawHistory.redo(this.history(), this.features()));
  }

  private step(done: { readonly state: DrawHistory; readonly present: readonly DrawFeature[] }): void {
    if (done.present === this.features()) return;
    this.history.set(done.state);
    this.set(done.present);
  }

  // ── On the map ──

  /** The map's events and keys; returns what takes them off again. */
  private listen(map: MapLibreMap): () => void {
    const canvas = map.getCanvas();
    const names = (): { readonly shapes: readonly string[]; readonly handles: string } => ({
      shapes: [`${this.layerId()}-fill`, `${this.layerId()}-line`, `${this.layerId()}-point`],
      handles: `${this.layerId()}-handles`,
    });
    const box = (point: { readonly x: number; readonly y: number }, pad: number): [[number, number], [number, number]] => [
      [point.x - pad, point.y - pad],
      [point.x + pad, point.y + pad],
    ];
    const hitShape = (point: { readonly x: number; readonly y: number }): DrawFeature | null => {
      const layers = names().shapes.filter((id) => map.getLayer(id));
      if (!layers.length) return null;
      const hit = map.queryRenderedFeatures(box(point, 4), { layers })[0];
      return this.features().find((feature) => feature.id === hit?.properties?.['fid']) ?? null;
    };
    const hitHandle = (point: { readonly x: number; readonly y: number }): { readonly feature: DrawFeature; readonly handle: DrawHandle } | null => {
      const feature = this.current();
      if (!feature || !map.getLayer(names().handles)) return null;
      const hit = map.queryRenderedFeatures(box(point, HIT_PX), { layers: [names().handles] })[0];
      const handle = handlesOf(feature).find((one) => one.key === hit?.properties?.['key']);
      return handle ? { feature: this.features().find((one) => one.id === feature.id) as DrawFeature, handle } : null;
    };
    const projection = {
      project: (at: LngLat) => map.project([at[0], at[1]]),
      unproject: (point: { readonly x: number; readonly y: number }): LngLat => {
        const at = map.unproject([point.x, point.y]);
        return [at.lng, at.lat];
      },
    };
    /** Where a pointer is, snapped to the vertices and sides of `snapTo` and of the other shapes. */
    const place = (event: MapMouseEvent | MapTouchEvent, exclude: string | null): LngLat => {
      const at: LngLat = [event.lngLat.lng, event.lngLat.lat];
      const radius = this.snapRadius();
      if (radius <= 0) return at;
      const own = snapTargetsOf(this.features() as readonly Feature[], exclude);
      const given = snapTargetsOf(this.snapTo());
      return snapPoint(at, { vertices: [...given.vertices, ...own.vertices], sides: [...given.sides, ...own.sides] }, projection, radius).at;
    };
    const cursor = (value: string): void => {
      canvas.style.cursor = value;
    };
    const resting = (): string => (this.shape() ? 'crosshair' : '');
    cursor(resting());
    let quiet = Number.NEGATIVE_INFINITY;
    let changed = false;

    const start = (event: MapMouseEvent | MapTouchEvent): void => {
      if (this.mode() !== 'select') return;
      const grip = hitHandle(event.point);
      if (grip) {
        event.preventDefault();
        this.drag.set({ feature: grip.feature, handle: grip.handle, at: grip.handle.at, moved: false });
        cursor('grabbing');
        return;
      }
      const feature = hitShape(event.point);
      if (!feature) return;
      // MapLibre does not pan for a press that was prevented.
      event.preventDefault();
      this.selected.set(feature.id);
      this.moving.set({ feature, from: [event.lngLat.lng, event.lngLat.lat], by: [0, 0] });
      cursor('grabbing');
    };
    const move = (event: MapMouseEvent | MapTouchEvent): void => {
      const drag = this.drag();
      const moving = this.moving();
      if (drag) {
        this.drag.set({ ...drag, at: place(event, drag.feature.id), moved: true });
        changed = true;
      } else if (moving) {
        this.moving.set({ ...moving, by: [event.lngLat.lng - moving.from[0], event.lngLat.lat - moving.from[1]] });
        changed = true;
      }
    };
    const end = (): void => {
      const drag = this.drag();
      const moving = this.moving();
      this.drag.set(null);
      this.moving.set(null);
      cursor(resting());
      if (drag && (drag.moved || drag.handle.kind === 'midpoint')) {
        quiet = Date.now();
        const next = dragHandle(drag.feature, drag.handle, drag.at);
        this.commit(this.features().map((one) => (one.id === next.id ? next : one)));
        this.onEdit.emit({ feature: next, action: ACTIONS[drag.handle.kind] });
      } else if (moving && changed) {
        quiet = Date.now();
        const next = translate(moving.feature, moving.by);
        this.commit(this.features().map((one) => (one.id === next.id ? next : one)));
        this.onEdit.emit({ feature: next, action: 'move' });
      }
      changed = false;
    };

    const onMouseDown = (event: MapMouseEvent): void => {
      if (event.originalEvent.button === 0) start(event);
    };
    const onMouseMove = (event: MapMouseEvent): void => {
      if (this.drag() || this.moving()) return move(event);
      if (this.shape()) {
        this.live.set(place(event, null));
        return;
      }
      cursor(hitHandle(event.point) || hitShape(event.point) ? 'grab' : resting());
    };
    const onClick = (event: MapMouseEvent): void => {
      if (Date.now() - quiet < DRAG_CLICK_MS) return;
      const shape = this.shape();
      if (!shape) {
        if (this.mode() === 'select' && !hitHandle(event.point)) this.selected.set(hitShape(event.point)?.id ?? null);
        return;
      }
      // The second click of a double click is part of the finish.
      if ((event.originalEvent as MouseEvent).detail === 2) return;
      const points = this.draft();
      const last = points.at(-1);
      const near = (p: LngLat): boolean => {
        const a = map.project([p[0], p[1]]);
        return Math.hypot(a.x - event.point.x, a.y - event.point.y) <= NEAR_PX;
      };
      // Pressing the last point again, or a polygon's first, finishes: what a touch screen has for a double click.
      if (last && (near(last) || (shape === 'polygon' && points.length >= 3 && near(points[0])))) {
        this.finish();
        return;
      }
      this.add(place(event, null));
    };
    const onDoubleClick = (event: MapMouseEvent): void => {
      if (!this.shape()) return;
      event.preventDefault();
      this.finish();
    };
    const onContext = (event: MapMouseEvent): void => {
      const grip = hitHandle(event.point);
      if (!grip || grip.handle.kind !== 'vertex') return;
      const next = removeVertex(grip.feature, grip.handle.index);
      if (!next) return;
      event.preventDefault();
      this.commit(this.features().map((one) => (one.id === next.id ? next : one)));
      this.onEdit.emit({ feature: next, action: 'delete-vertex' });
    };
    const onTouchStart = (event: MapTouchEvent): void => {
      this.live.set(null);
      if (event.points.length !== 1) return;
      start(event);
      // Pressing the last point again finishes: keep it from MapLibre's tap zoom.
      const last = this.draft().at(-1);
      if (this.shape() && last) {
        const a = map.project([last[0], last[1]]);
        if (Math.hypot(a.x - event.point.x, a.y - event.point.y) <= NEAR_PX) event.preventDefault();
      }
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || typing(event.target) || !this.active()) return;
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      if (mod && (key === 'z' || key === 'y')) {
        if (key === 'y' || event.shiftKey) this.redo();
        else this.undo();
      } else if (mod || event.altKey) {
        return;
      } else if (key === 'enter') {
        if (!this.shape() || !complete(this.shape() as DrawShape, this.draft())) return;
        this.finish();
      } else if (key === 'escape') {
        if (this.draft().length) this.cancel();
        else if (this.selected() !== null) this.selected.set(null);
        else return;
      } else if (key === 'backspace' || key === 'delete') {
        if (this.draft().length) this.draft.update((points) => points.slice(0, -1));
        else if (!this.delete()) return;
      } else {
        return;
      }
      event.preventDefault();
    };
    const keyTarget: EventTarget = this.globalKeys() ? this.host.ownerDocument : canvas;
    const keep = (): void => this.live.set(null);

    map.on('mousedown', onMouseDown);
    map.on('mousemove', onMouseMove);
    map.on('mouseup', end);
    map.on('mouseout', keep);
    map.on('click', onClick);
    map.on('dblclick', onDoubleClick);
    map.on('contextmenu', onContext);
    map.on('touchstart', onTouchStart);
    map.on('touchmove', move);
    map.on('touchend', end);
    map.on('touchcancel', end);
    keyTarget.addEventListener('keydown', onKey as EventListener);
    return () => {
      map.off('mousedown', onMouseDown);
      map.off('mousemove', onMouseMove);
      map.off('mouseup', end);
      map.off('mouseout', keep);
      map.off('click', onClick);
      map.off('dblclick', onDoubleClick);
      map.off('contextmenu', onContext);
      map.off('touchstart', onTouchStart);
      map.off('touchmove', move);
      map.off('touchend', end);
      map.off('touchcancel', end);
      keyTarget.removeEventListener('keydown', onKey as EventListener);
      cursor('');
      this.drag.set(null);
      this.moving.set(null);
      this.live.set(null);
    };
  }

  /** Keeps the shapes, the shape in progress and the grips on the map. */
  private draw(): void {
    let drawn = '';
    injectDrawing(
      (map) => {
        this.theme();
        const id = this.layerId();
        drawn = id;
        const slot = this.slot();
        const rank = this.rank();
        const color = resolveCssColor(this.host, this.color());
        const edge = resolveCssColor(this.host, 'var(--p-content-background)');
        const own = (name: string): ExpressionSpecification => ['coalesce', ['get', name], color] as unknown as ExpressionSpecification;
        const chosen = (yes: number, no: number): ExpressionSpecification => ['case', ['boolean', ['get', 'selected'], false], yes, no] as unknown as ExpressionSpecification;
        const shapes = renderFeatures(this.shown(), this.selected());
        for (const feature of shapes.features) {
          const given = feature.properties?.['color'];
          if (typeof given === 'string') (feature.properties as Record<string, unknown>)['color'] = resolveCssColor(this.host, given);
        }
        const grips = renderHandles(this.current(), this.drag()?.handle.key ?? null);
        const draft = renderDraft(this.shape(), this.draft(), this.live());
        syncSource(map, id, { type: 'geojson', data: shapes });
        syncSource(map, `${id}-draft`, { type: 'geojson', data: draft });
        syncSource(map, `${id}-handles`, { type: 'geojson', data: grips });
        const polygon: ExpressionSpecification = ['==', ['geometry-type'], 'Polygon'] as unknown as ExpressionSpecification;
        const line: ExpressionSpecification = ['!=', ['geometry-type'], 'Point'] as unknown as ExpressionSpecification;
        const point: ExpressionSpecification = ['==', ['geometry-type'], 'Point'] as unknown as ExpressionSpecification;
        syncLayer(map, { id: `${id}-fill`, type: 'fill', source: id, filter: polygon, paint: { 'fill-color': own('color'), 'fill-opacity': chosen(0.3, 0.18) } }, slot, rank);
        syncLayer(map, { id: `${id}-line`, type: 'line', source: id, filter: line, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': own('color'), 'line-width': chosen(3.5, 2.5) } }, slot, rank + 0.1);
        syncLayer(map, { id: `${id}-point`, type: 'circle', source: id, filter: point, paint: { 'circle-color': own('color'), 'circle-radius': chosen(8, 6), 'circle-stroke-color': edge, 'circle-stroke-width': 2 } }, slot, rank + 0.2);
        syncLayer(map, { id: `${id}-draft-fill`, type: 'fill', source: `${id}-draft`, filter: polygon, paint: { 'fill-color': color, 'fill-opacity': 0.12 } }, 'lines', rank);
        syncLayer(map, { id: `${id}-draft-line`, type: 'line', source: `${id}-draft`, filter: line, layout: { 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': 2, 'line-dasharray': [2, 1.5] } }, 'lines', rank + 0.1);
        syncLayer(map, { id: `${id}-draft-dots`, type: 'circle', source: `${id}-draft`, filter: point, paint: { 'circle-color': color, 'circle-radius': 4.5, 'circle-stroke-color': edge, 'circle-stroke-width': 2 } }, 'lines', rank + 0.2);
        const middle: ExpressionSpecification = ['==', ['get', 'kind'], 'midpoint'] as unknown as ExpressionSpecification;
        syncLayer(
          map,
          {
            id: `${id}-handles`,
            type: 'circle',
            source: `${id}-handles`,
            paint: {
              'circle-radius': ['case', middle, 4, ['boolean', ['get', 'active'], false], 8, 6.5] as unknown as ExpressionSpecification,
              'circle-color': ['case', middle, edge, color] as unknown as ExpressionSpecification,
              'circle-stroke-color': ['case', middle, color, edge] as unknown as ExpressionSpecification,
              'circle-stroke-width': 2,
            },
          },
          'selection',
          rank,
        );
      },
      (map) => {
        const names = ['fill', 'line', 'point', 'draft-fill', 'draft-line', 'draft-dots', 'handles'].map((part) => `${drawn}-${part}`);
        removeDrawing(map, names, [drawn, `${drawn}-draft`, `${drawn}-handles`]);
      },
    );
  }
}
