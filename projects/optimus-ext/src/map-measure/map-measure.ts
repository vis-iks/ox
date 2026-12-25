import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, model, output, signal, untracked, booleanAttribute } from '@angular/core';
import { type LngLat, formatArea, formatDistance } from 'optimus-ext/geo';
import {
  OX_MAP,
  type MapSlot,
  drawingId,
  injectDrawing,
  injectThemeVersion,
  labelLook,
  removeDrawing,
  resolvePaint,
  syncLayer,
  syncSource,
} from 'optimus-ext/maplibre';
import type { LayerSpecification, Map as MapLibreMap, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import {
  EMPTY_MEASURE,
  type MeasureControl,
  type MeasureHistory,
  type MeasureKind,
  type MeasureLeg,
  type MeasureResult,
  type MeasureTotals,
  type MeasureValue,
  NO_HISTORY,
  addPoint,
  drawFeatures,
  legFeatures,
  measurable,
  measureHistory,
  measureLegs,
  measureTotals,
  movePoint,
  removePoint,
  withKind,
} from './map-measure-model';

/** Two taps this close in time (ms) and place (px) are a double tap: MapLibre's own tap zoom limits. */
const DOUBLE_TAP_MS = 500;
const DOUBLE_TAP_SLOP = 30;
/** A click that follows a drag this soon is the drag's end, not a new point. */
const DRAG_CLICK_MS = 300;

/** A key pressed while typing is not the map's. */
function typing(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return !!element && (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) || element.isContentEditable);
}

/**
 * Measures a distance or an area on the map. Click to add points with a live segment to the
 * pointer; a double click, a double tap or Enter finishes (and never zooms the map); drag a point
 * to move it; right click one, or Backspace for the last, to remove it; Ctrl+Z and Ctrl+Shift+Z
 * undo and redo; Escape clears (undoable). Each leg is labelled with its length. The drawing is
 * `value`, two-way, so it can be kept in a URL or saved; `line` is the same points snapped
 * elsewhere (to roads), which is then what is measured. Put it inside `ox-map`; `ox-map-measure-panel`
 * lists the legs and totals.
 *
 * ```html
 * <ox-map [basemap]="style"><ox-map-measure [(value)]="drawing" (onFinish)="show($event)" /></ox-map>
 * ```
 */
@Component({ selector: 'ox-map-measure', template: '', changeDetection: ChangeDetectionStrategy.OnPush, host: { style: 'display: none' } })
export class OxMapMeasure implements MeasureControl {
  /** The id of its source on the MapLibre map; its layers are `<id>-fill`, `-guide`, `-hot`, `-line`, `-vertices` and `-labels`. */
  readonly layerId = input(drawingId('measure'));
  /** The drawing, `{ kind, points }`; two-way. */
  readonly value = model<MeasureValue>(EMPTY_MEASURE);
  /** The points as snapped to roads or paths elsewhere (a line); what is measured and drawn for a `line`, and what the legs are cut from. */
  readonly line = input<readonly LngLat[] | null>(null);
  /** Takes clicks and keys. `false` only shows the drawing. */
  readonly active = input(true, { transform: booleanAttribute });
  /** The leg a list points at, drawn stronger on the map; two-way. */
  readonly hover = model<number | null>(null);
  /** The language of the lengths and areas; the browser's by default. */
  readonly locale = input<string | undefined>(undefined);
  /** Any CSS colour, tokens too. */
  readonly color = input('var(--p-primary-color)');
  /** The length of each leg on the map. */
  readonly labels = input(true, { transform: booleanAttribute });
  /** Keys work anywhere on the page, not only while the map has focus (typing is left alone). */
  readonly globalKeys = input(false, { transform: booleanAttribute });
  /** Its place among what is drawn; the fill, line and points each keep their own slot. */
  readonly rank = input(10);

  /** A double click, a double tap or Enter finished a measurable drawing. */
  readonly onFinish = output<MeasureResult>();

  private readonly ref = inject(OX_MAP);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly history = signal<MeasureHistory>(NO_HISTORY);
  /** The last value this component set, to tell a change from outside (which drops the history). */
  private readonly known = signal<MeasureValue | null>(null);
  private readonly finishedValue = signal<MeasureValue | null>(null);
  private readonly dragged = signal<{ readonly index: number; readonly at: LngLat } | null>(null);
  private readonly live = signal<LngLat | null>(null);

  readonly canUndo = computed(() => this.history().past.length > 0);
  readonly canRedo = computed(() => this.history().future.length > 0);
  readonly finished = computed(() => this.value() === this.finishedValue());
  /** The drawing as shown now: with the point being dragged where it is. */
  private readonly shown = computed(() => {
    const drag = this.dragged();
    return drag ? movePoint(this.value(), drag.index, drag.at) : this.value();
  });
  readonly legs = computed<readonly MeasureLeg[]>(() => measureLegs(this.shown(), this.line()));
  readonly totals = computed<MeasureTotals>(() => measureTotals(this.shown(), this.line()));

  constructor() {
    effect(() => {
      const value = this.value();
      if (value !== untracked(this.known)) untracked(() => this.history.set(NO_HISTORY));
    });
    this.draw();
    effect((onCleanup) => {
      const map = this.ref.map();
      if (!map || !this.active()) return;
      untracked(() => onCleanup(this.listen(map)));
    });
  }

  // ── What can be done to it ──

  /** Puts `next` in place of the drawing, one step on the undo stack; a finished drawing stays finished. */
  private commit(next: MeasureValue): void {
    const present = this.value();
    const wasFinished = this.finished();
    const done = measureHistory.commit(this.history(), present, next);
    this.history.set(done.state);
    this.set(done.present);
    if (wasFinished && done.present.points.length) this.finishedValue.set(done.present);
  }

  private set(value: MeasureValue): void {
    this.known.set(value);
    this.value.set(value);
  }

  /** A point more at `at`, unless the drawing is finished. */
  add(at: LngLat): void {
    if (!this.finished()) this.commit(addPoint(this.value(), at));
  }

  /** Finishes a measurable drawing: clicks no longer extend it until it is changed or cleared. */
  finish(): void {
    const value = this.value();
    if (!measurable(value) || this.finished()) return;
    this.finishedValue.set(value);
    this.live.set(null);
    this.onFinish.emit({ value, ...this.totals(), legs: this.legs() });
  }

  /** Takes the point at `index` away. */
  removePoint(index: number): void {
    this.hover.set(null);
    this.commit(removePoint(this.value(), index));
  }

  /** Measures a line or an area; the points stay. */
  setKind(kind: MeasureKind): void {
    this.commit(withKind(this.value(), kind));
  }

  /** Takes every point away, one step on the undo stack; `false` when there was none. */
  clear(): boolean {
    const value = this.value();
    if (!value.points.length) return false;
    this.hover.set(null);
    this.finishedValue.set(null);
    this.commit({ ...value, points: [] });
    return true;
  }

  undo(): void {
    const done = measureHistory.undo(this.history(), this.value());
    this.apply(done);
  }

  redo(): void {
    const done = measureHistory.redo(this.history(), this.value());
    this.apply(done);
  }

  private apply(done: { readonly state: MeasureHistory; readonly present: MeasureValue }): void {
    if (done.present === this.value()) return;
    this.history.set(done.state);
    this.set(done.present);
    this.finishedValue.set(null);
  }

  // ── On the map ──

  /** The map's events and keys; returns what takes them off again. */
  private listen(map: MapLibreMap): () => void {
    const canvas = map.getCanvas();
    const vertices = (): string => `${this.layerId()}-vertices`;
    const vertexAt = (point: { readonly x: number; readonly y: number }): number | null => {
      if (!map.getLayer(vertices())) return null;
      const hit = map.queryRenderedFeatures([point.x, point.y], { layers: [vertices()] })[0];
      const index = Number(hit?.properties?.['index']);
      return hit && Number.isInteger(index) ? index : null;
    };
    let drag: { readonly index: number; moved: boolean } | null = null;
    let quiet = Number.NEGATIVE_INFINITY;
    let doubleTapped = Number.NEGATIVE_INFINITY;
    let tap: { readonly x: number; readonly y: number } | null = null;
    let lastTap: { readonly x: number; readonly y: number; readonly time: number } | null = null;
    const cursor = (value: string): void => {
      canvas.style.cursor = value;
    };
    cursor('crosshair');

    const endDrag = (): void => {
      const current = drag;
      const at = this.dragged();
      drag = null;
      this.dragged.set(null);
      cursor('crosshair');
      if (current?.moved && at) {
        quiet = Date.now();
        this.commit(movePoint(this.value(), at.index, at.at));
      }
    };
    const startDrag = (event: MapMouseEvent | MapTouchEvent): boolean => {
      const index = vertexAt(event.point);
      if (index === null) return false;
      // MapLibre does not pan for a press that was prevented.
      event.preventDefault();
      drag = { index, moved: false };
      cursor('grabbing');
      return true;
    };
    const moveDrag = (event: MapMouseEvent | MapTouchEvent): void => {
      if (!drag) return;
      drag.moved = true;
      this.dragged.set({ index: drag.index, at: [event.lngLat.lng, event.lngLat.lat] });
    };

    const onMouseDown = (event: MapMouseEvent): void => {
      if (event.originalEvent.button === 0) startDrag(event);
    };
    const onMouseMove = (event: MapMouseEvent): void => {
      if (drag) return moveDrag(event);
      this.live.set([event.lngLat.lng, event.lngLat.lat]);
      cursor(vertexAt(event.point) === null ? 'crosshair' : 'grab');
    };
    const onMouseUp = (): void => {
      if (drag) endDrag();
    };
    const onMouseOut = (): void => this.live.set(null);
    const onClick = (event: MapMouseEvent): void => {
      if (Date.now() - quiet < DRAG_CLICK_MS || vertexAt(event.point) !== null) return;
      // The second click of a double click, or the one a browser sends for a double tap's second tap, is part of the finish.
      if ((event.originalEvent as MouseEvent).detail === 2 || Date.now() - doubleTapped < DOUBLE_TAP_MS) return;
      this.add([event.lngLat.lng, event.lngLat.lat]);
    };
    const onDoubleClick = (event: MapMouseEvent): void => {
      // A double click finishes and never zooms the map.
      event.preventDefault();
      if (Date.now() - doubleTapped >= DOUBLE_TAP_MS) this.finish();
    };
    const onContext = (event: MapMouseEvent): void => {
      const index = vertexAt(event.point);
      if (index === null) return;
      event.preventDefault();
      this.removePoint(index);
    };

    const near = (first: { readonly x: number; readonly y: number; readonly time: number }, second: { readonly x: number; readonly y: number }): boolean =>
      Date.now() - first.time < DOUBLE_TAP_MS && Math.hypot(second.x - first.x, second.y - first.y) <= DOUBLE_TAP_SLOP;
    // MapLibre zooms on a double tap with its own touch handler, not on `dblclick`, and browsers
    // differ in the clicks they send for it: so it is recognised from the touches, and its second
    // touch kept from MapLibre's tap zoom.
    const onTouchStart = (event: MapTouchEvent): void => {
      this.live.set(null);
      tap = null;
      if (event.points.length !== 1) {
        lastTap = null;
        return;
      }
      if (startDrag(event)) return;
      tap = { x: event.point.x, y: event.point.y };
      if (lastTap && near(lastTap, tap)) event.preventDefault();
    };
    const onTouchMove = (event: MapTouchEvent): void => {
      if (drag) return moveDrag(event);
      if (tap && Math.hypot(event.point.x - tap.x, event.point.y - tap.y) > DOUBLE_TAP_SLOP) tap = lastTap = null;
    };
    const onTouchEnd = (): void => {
      if (drag) return endDrag();
      const end = tap;
      tap = null;
      if (!end) return;
      const now = Date.now();
      if (lastTap && near(lastTap, end)) {
        lastTap = null;
        doubleTapped = now;
        this.finish();
        return;
      }
      lastTap = { ...end, time: now };
    };
    const onTouchCancel = (): void => {
      tap = lastTap = null;
      if (drag) endDrag();
    };

    const onKey = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || typing(event.target)) return;
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      if (mod && (key === 'z' || key === 'y')) {
        if (key === 'y' || event.shiftKey) this.redo();
        else this.undo();
      } else if (mod || event.altKey) {
        return;
      } else if (key === 'enter') {
        if (!measurable(this.value()) || this.finished()) return;
        this.finish();
      } else if (key === 'escape') {
        if (!this.clear()) return;
      } else if (key === 'backspace' || key === 'delete') {
        const count = this.value().points.length;
        if (!count) return;
        this.removePoint(count - 1);
      } else {
        return;
      }
      event.preventDefault();
    };
    const keyTarget: EventTarget = this.globalKeys() ? this.host.ownerDocument : canvas;

    map.on('mousedown', onMouseDown);
    map.on('mousemove', onMouseMove);
    map.on('mouseup', onMouseUp);
    map.on('mouseout', onMouseOut);
    map.on('click', onClick);
    map.on('dblclick', onDoubleClick);
    map.on('contextmenu', onContext);
    map.on('touchstart', onTouchStart);
    map.on('touchmove', onTouchMove);
    map.on('touchend', onTouchEnd);
    map.on('touchcancel', onTouchCancel);
    keyTarget.addEventListener('keydown', onKey as EventListener);
    return () => {
      map.off('mousedown', onMouseDown);
      map.off('mousemove', onMouseMove);
      map.off('mouseup', onMouseUp);
      map.off('mouseout', onMouseOut);
      map.off('click', onClick);
      map.off('dblclick', onDoubleClick);
      map.off('contextmenu', onContext);
      map.off('touchstart', onTouchStart);
      map.off('touchmove', onTouchMove);
      map.off('touchend', onTouchEnd);
      map.off('touchcancel', onTouchCancel);
      keyTarget.removeEventListener('keydown', onKey as EventListener);
      cursor('');
      this.dragged.set(null);
      this.live.set(null);
    };
  }

  /** Keeps the drawing on the map: fill, guides, the line, the points and the legs' lengths. */
  private draw(): void {
    const theme = injectThemeVersion();
    let drawn = '';
    const names = (id: string) => ({
      fill: `${id}-fill`,
      guide: `${id}-guide`,
      hot: `${id}-hot`,
      line: `${id}-line`,
      vertices: `${id}-vertices`,
      labels: `${id}-labels`,
      legs: `${id}-legs`,
    });
    injectDrawing(
      (map) => {
        theme();
        const id = this.layerId();
        const shown = this.shown();
        const line = this.line();
        const live = this.active() && !this.finished() && !this.dragged() ? this.live() : null;
        const hover = this.hover();
        const locale = this.locale();
        const labels = this.labels();
        const color = this.color();
        const rank = this.rank();
        const lengths = (metres: number): string => formatDistance(metres, locale);
        const ids = names(id);
        drawn = id;
        syncSource(map, id, { type: 'geojson', data: drawFeatures(shown, line, live) });
        syncSource(map, ids.legs, { type: 'geojson', data: legFeatures(this.legs(), hover, lengths) });
        const add = (slot: MapSlot, at: number, layer: LayerSpecification): void => syncLayer(map, resolvePaint(this.host, layer), slot, rank + at);
        const ground = 'var(--p-content-background)';
        add('areas', 0, { id: ids.fill, type: 'fill', source: id, filter: ['==', ['get', 'role'], 'fill'], paint: { 'fill-color': color, 'fill-opacity': 0.15 } });
        add('lines', 0, {
          id: ids.guide,
          type: 'line',
          source: id,
          filter: ['==', ['get', 'role'], 'guide'],
          paint: { 'line-color': color, 'line-width': 2, 'line-opacity': 0.6, 'line-dasharray': [2, 2] },
        });
        add('lines', 1, {
          id: ids.hot,
          type: 'line',
          source: ids.legs,
          filter: ['all', ['==', ['get', 'role'], 'leg'], ['get', 'hot']],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': color, 'line-width': 10, 'line-opacity': 0.35 },
        });
        add('lines', 2, {
          id: ids.line,
          type: 'line',
          source: id,
          filter: ['==', ['get', 'role'], 'line'],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': color, 'line-width': 4 },
        });
        add('selection', 0, {
          id: ids.vertices,
          type: 'circle',
          source: id,
          filter: ['==', ['get', 'role'], 'vertex'],
          paint: { 'circle-radius': ['case', ['get', 'first'], 6, 5], 'circle-color': ground, 'circle-stroke-color': color, 'circle-stroke-width': 2.5 },
        });
        // A style without glyphs (no basemap) cannot letter anything.
        if (labels && map.getStyle()?.glyphs) {
          const look = labelLook(this.host, map);
          add('selection', 1, {
            id: ids.labels,
            type: 'symbol',
            source: ids.legs,
            // A leg shorter than about 60 px on screen goes unlabelled (the zoom is read at whole levels).
            filter: ['all', ['==', ['get', 'role'], 'leg-label'], ['>=', ['zoom'], ['get', 'minzoom']]],
            layout: { 'text-field': ['get', 'label'], 'text-font': [...look.font], 'text-size': 12, 'text-allow-overlap': false },
            paint: { 'text-color': look.color, 'text-halo-color': look.halo, 'text-halo-width': 2 },
          });
        } else if (map.getLayer(ids.labels)) {
          removeDrawing(map, [ids.labels]);
        }
      },
      (map) => {
        const ids = names(drawn);
        removeDrawing(map, [ids.labels, ids.vertices, ids.line, ids.hot, ids.guide, ids.fill], [ids.legs, drawn]);
      },
    );
  }

  /** The totals as words: "1.2 km" for a line, "2.35 ha" with its perimeter for an area; `—` before there is enough. */
  readonly text = computed<string>(() => {
    const value = this.shown();
    if (!measurable(value)) return '—';
    const totals = this.totals();
    return value.kind === 'line' ? formatDistance(totals.length, this.locale()) : `${formatArea(totals.area ?? 0, this.locale())} · ${formatDistance(totals.length, this.locale())}`;
  });
}
