import { readMapTexts } from 'optimus-ext/geo';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import type { LngLat } from 'optimus-ext/geo';
import { CONTROL_MOVE, OX_MAP, type MapSlot, drawingId, injectDrawing, injectThemeVersion, installMarkerImages, labelLook, markerLabel, removeDrawing, resolveCssColor, syncLayer, syncSource } from 'optimus-ext/maplibre';
import { type GeoJSONSource, type MapMouseEvent, Marker, type PointLike } from 'maplibre-gl';
import { map as mapTo } from 'rxjs';
import {
  MARKER_RING,
  type MapMarkerItem,
  type MapSeverity,
  SEVERITY_COLORS,
  markerFeatures,
  markerLayerIds,
  markerLayers,
  markerSource,
  ringFilter,
  ringWidth,
  selectedFilter,
} from './map-markers-model';
import { MapMarkersStyle } from './map-markers-style';

/** Attributes for each element of `ox-map-markers`, through `pt`, as every Optimus component takes them. */
export interface MapMarkersPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
}

/** Attributes for each element of `ox-map-marker`, through `pt`. */
export interface MapMarkerPassThrough {
  host?: Record<string, unknown>;
  marker?: Record<string, unknown>;
  dot?: Record<string, unknown>;
}

/** The texts of `ox-map-markers`: `label` (the list's name) is spoken, so it is under `translation.aria`. */
export const MAP_MARKERS_TRANSLATION_KEYS = { label: 'oxMapMarkersLabel' } as const;
/** The texts of `ox-map-marker`, both spoken: its name, and how to move it. */
export const MAP_MARKER_TRANSLATION_KEYS = { label: 'oxMapMarkerLabel', draggable: 'oxMapMarkerDraggable' } as const;

/** What the list item's template gets. */
export interface MapMarkerItemContext {
  readonly $implicit: MapMarkerItem;
  readonly selected: boolean;
}

/** Draws each entry of the list of places that stands for the canvas (what a screen reader and the keyboard use). */
@Directive({ selector: 'ng-template[oxMapMarkersItem]' })
export class OxMapMarkersItem {
  readonly template = inject<TemplateRef<MapMarkerItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapMarkersItem, context: unknown): context is MapMarkerItemContext {
    void context;
    return true;
  }
}

const MAP_MARKERS_INSTANCE = new InjectionToken<OxMapMarkers>('MAP_MARKERS_INSTANCE');

function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Many places on the map, drawn in the canvas, so thousands stay fast: a disc (or pin) in the item's
 * colour with its icon, the name under it, and clusters where they would cover each other (a click
 * zooms in). Hover and the selected place get a ring. `selectedId` is two-way and `onSelect` says
 * what was picked. The names are lettered in the basemap's own font; a basemap without `glyphs`
 * (a plain ground, a raster basemap) has no font to letter them in, so then the names are left
 * out and the icons and clusters still show. The same places are in the page as a list for the
 * keyboard and screen readers (`listLimit`). For one place with content of your own use `ox-map-marker`.
 *
 * ```html
 * <ox-map-markers [items]="places" [(selectedId)]="placeId" (onSelect)="open($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-markers',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (listed().length) {
      <ul [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="ariaLabel() ?? texts().label">
        @for (item of listed(); track item.id) {
          <li>
            <button
              type="button"
              [class]="cx('item')"
              [pBind]="ptm('item')"
              [attr.aria-pressed]="item.id === selectedId()"
              (focus)="focused.set(item.id)"
              (blur)="focused.set(null)"
              (click)="pick(item)"
            >
              @if (ownItem(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item, selected: item.id === selectedId() }" />
              } @else {
                {{ item.label ?? item.id }}
              }
            </button>
          </li>
        }
      </ul>
    }
  `,
  providers: [MapMarkersStyle, { provide: MAP_MARKERS_INSTANCE, useExisting: OxMapMarkers }, { provide: PARENT_INSTANCE, useExisting: OxMapMarkers }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapMarkers extends BaseComponent<MapMarkersPassThrough> {
  componentName = 'OxMapMarkers';
  $pcOxMapMarkers: OxMapMarkers | undefined = inject(MAP_MARKERS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapMarkersStyle);

  /** The id of the markers' source on the MapLibre map; its layers are `<id>-ring`, `-clusters`, `-points` and `-selected`. */
  readonly layerId = input(drawingId('markers'));
  /** The places. */
  readonly items = input<readonly MapMarkerItem[]>([]);
  /** `disc` has its point in the middle, `pin` at its tip. */
  readonly shape = input<'disc' | 'pin'>('disc');
  /** Places that would cover each other become one bubble with their count; a click on it zooms in. */
  readonly cluster = input(true, { transform: booleanAttribute });
  /** How close, in pixels, places must be to cluster. */
  readonly clusterRadius = input(40);
  /** From this zoom on every place stands alone. */
  readonly clusterMaxZoom = input(14);
  /** The names under the markers; they need a basemap with `glyphs`. */
  readonly labels = input(true, { transform: booleanAttribute });
  /** The colours of the severities, over the theme's (`oxmapmarkers.severity.*` tokens). */
  readonly severityColors = input<Readonly<Partial<Record<MapSeverity, string>>>>({});
  /** The selected place's id, drawn with a ring; two-way. */
  readonly selectedId = model<string | null>(null);
  /** The most places the page lists for the keyboard and screen readers; `0` leaves the list out. */
  readonly listLimit = input(100);
  /** The accessible name of the list of places (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** Its place among what is drawn. */
  readonly slot = input<MapSlot>('markers');
  /** Its place in the slot: lower is further down. */
  readonly rank = input<number>();
  /** `oxMapMarkersItem` as an input, for a wrapper that passes its own content on. */
  readonly itemTemplate = input<TemplateRef<MapMarkerItemContext> | null>(null);

  /** A place was picked: clicked on the map, or chosen in the list. */
  readonly onSelect = output<MapMarkerItem>();
  /** The place under the pointer, `null` when it leaves. */
  readonly onHover = output<MapMarkerItem | null>();

  private readonly itemChild = contentChild(OxMapMarkersItem);
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly listed = computed(() => this.items().slice(0, Math.max(0, this.listLimit())));
  protected readonly focused = signal<string | null>(null);
  private readonly hovered = signal<string | null>(null);
  private readonly byId = computed(() => new Map(this.items().map((item) => [item.id, item])));

  private readonly ref = inject(OX_MAP);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    super();
    const theme = injectThemeVersion();
    let drawn = '';
    injectDrawing(
      (map) => {
        theme();
        const id = this.layerId();
        const items = this.items();
        const shape = this.shape();
        const cluster = this.cluster();
        const severityColors = { ...SEVERITY_COLORS, ...this.severityColors() };
        // The ring follows the selection in its own effect: moving it must not draw every place again.
        const selected = untracked(() => this.selectedId());
        const hovered = untracked(() => this.ringed());
        drawn = id;
        installMarkerImages(map);
        const resolve = (css: string): string => resolveCssColor(this.element, css);
        // The names are lettered in the basemap's font, and a basemap without `glyphs` has none.
        const lettered = this.labels() && !!map.getStyle()?.glyphs;
        syncSource(
          map,
          id,
          markerSource(markerFeatures(items, { shape, resolve, severityColors }), { cluster, radius: this.clusterRadius(), maxZoom: this.clusterMaxZoom() }),
        );
        const layers = markerLayers(id, {
          shape,
          fill: resolve('var(--p-primary-color)'),
          stroke: resolve('#ffffff'),
          ink: resolve('#ffffff'),
          ring: resolve(MARKER_RING),
          label: lettered ? markerLabel(labelLook(this.element, map), false) : null,
          cluster,
          selected,
          hovered,
        });
        layers.forEach((layer, i) => syncLayer(map, layer, this.slot(), (this.rank() ?? 100) + i / 100));
      },
      (map) => removeDrawing(map, markerLayerIds(drawn), [drawn]),
    );

    // The ring: the selected place and the one under the pointer or in focus.
    effect(() => {
      const selected = this.selectedId();
      const ringed = this.ringed();
      const map = this.ref.map();
      const ring = `${this.layerId()}-ring`;
      if (!map?.getLayer(ring)) return;
      map.setFilter(ring, ringFilter(selected, ringed));
      map.setPaintProperty(ring, 'circle-stroke-width', ringWidth(selected));
      map.setFilter(`${this.layerId()}-selected`, selectedFilter(selected));
    });

    effect((onCleanup) => {
      const map = this.ref.map();
      const id = this.layerId();
      if (!map) return;
      const own = (): string[] => [`${id}-points`, `${id}-clusters`].filter((layer) => map.getLayer(layer));
      const hit = (event: MapMouseEvent) => {
        const layers = own();
        return layers.length ? map.queryRenderedFeatures(event.point, { layers })[0] : undefined;
      };
      const click = (event: MapMouseEvent): void => {
        const feature = hit(event);
        if (!feature) return;
        const properties = feature.properties as { readonly cluster_id?: number; readonly id?: string };
        if (properties.cluster_id !== undefined) {
          const center = (feature.geometry as unknown as { readonly coordinates: [number, number] }).coordinates;
          void (map.getSource(id) as GeoJSONSource | undefined)?.getClusterExpansionZoom(properties.cluster_id).then((zoom) => {
            map.easeTo({ center, zoom: zoom + 0.5, ...(reducedMotion() ? { duration: 0 } : {}) }, CONTROL_MOVE);
          });
          return;
        }
        const item = properties.id === undefined ? undefined : this.byId().get(properties.id);
        if (item) this.pick(item);
      };
      const move = (event: MapMouseEvent): void => {
        const feature = hit(event);
        const properties = feature?.properties as { readonly cluster_id?: number; readonly id?: string } | undefined;
        const hoveredId = properties && properties.cluster_id === undefined ? (properties.id ?? null) : null;
        map.getCanvas().style.cursor = feature ? 'pointer' : '';
        if (hoveredId === untracked(() => this.hovered())) return;
        this.hovered.set(hoveredId);
        this.onHover.emit(hoveredId === null ? null : (this.byId().get(hoveredId) ?? null));
      };
      const leave = (): void => {
        if (untracked(() => this.hovered()) === null) return;
        this.hovered.set(null);
        this.onHover.emit(null);
      };
      map.on('click', click);
      map.on('mousemove', move);
      map.on('mouseout', leave);
      onCleanup(() => {
        map.off('click', click);
        map.off('mousemove', move);
        map.off('mouseout', leave);
        map.getCanvas().style.cursor = '';
      });
    });
  }

  /** The place that is ringed besides the selected one: under the pointer, else in focus in the list. */
  private readonly ringed = computed<string | null>(() => this.hovered() ?? this.focused());

  /** Selects a place and says so. */
  protected pick(item: MapMarkerItem): void {
    this.selectedId.set(item.id);
    this.onSelect.emit(item);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof MAP_MARKERS_TRANSLATION_KEYS, string>> {
    return readMapTexts(this.config.translation, MAP_MARKERS_TRANSLATION_KEYS, { label: 'Places on the map' }, ['label']);
  }
}

/** What the content of an `ox-map-marker` gets. */
export interface MapMarkerContext {
  readonly $implicit: LngLat;
  readonly dragging: boolean;
}

/** Draws what is on the map at the marker's position, in place of the default dot. */
@Directive({ selector: 'ng-template[oxMapMarkerContent]' })
export class OxMapMarkerContent {
  readonly template = inject<TemplateRef<MapMarkerContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapMarkerContent, context: unknown): context is MapMarkerContext {
    void context;
    return true;
  }
}

const MAP_MARKER_INSTANCE = new InjectionToken<OxMapMarker>('MAP_MARKER_INSTANCE');

/**
 * One marker at a position, with HTML of your own in it: a photo, a badge, a button, a chart.
 * Put whatever you like inside, or nothing for a dot. It is a real element, so it can be focused,
 * clicked (`(click)` on it) and styled. With `draggable` it moves by pointer and, once focused,
 * with the arrow keys (shift for bigger steps); `position` is two-way and `onDragEnd` says when a
 * move is done. For many places use `ox-map-markers`: this is one element each. The map takes the
 * element to itself, so in an `@for` whose order can change, put each marker in a `<div>` of its own.
 *
 * ```html
 * <ox-map-marker [(position)]="here" draggable label="Meeting point"><img src="me.png" alt="" /></ox-map-marker>
 * ```
 */
@Component({
  selector: 'ox-map-marker',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (ownContent(); as own) {
      <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: position(), dragging: dragging() }" />
    } @else {
      <ng-content><span [class]="cx('dot')" [pBind]="ptm('dot')"></span></ng-content>
    }
  `,
  providers: [MapMarkersStyle, { provide: MAP_MARKER_INSTANCE, useExisting: OxMapMarker }, { provide: PARENT_INSTANCE, useExisting: OxMapMarker }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('marker')",
    '[attr.role]': "draggable() ? 'button' : null",
    '[attr.tabindex]': 'draggable() ? 0 : null',
    '[attr.aria-label]': 'label() ?? (draggable() ? texts().label : null)',
    '[attr.aria-description]': 'draggable() ? texts().draggable : null',
    '(keydown)': 'onKey($event)',
  },
  hostDirectives: [Bind],
})
export class OxMapMarker extends BaseComponent<MapMarkerPassThrough> {
  componentName = 'OxMapMarker';
  $pcOxMapMarker: OxMapMarker | undefined = inject(MAP_MARKER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapMarkersStyle);

  /** Where the marker is, `[longitude, latitude]`; two-way, it follows a drag. */
  readonly position = model<LngLat>([0, 0]);
  /** Can be moved: by pointer, and with the arrow keys once focused. */
  readonly draggable = input(false, { transform: booleanAttribute });
  /** Which part of the marker sits on the position. */
  readonly anchor = input<'center' | 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('center');
  /** Pixels the marker is moved from its anchor, `[x, y]`. */
  readonly offset = input<readonly [number, number]>([0, 0]);
  /** The marker's accessible name (already translated); a draggable one without gets the translation's. */
  readonly label = input<string | null>(null);
  /** Pixels one arrow key moves a draggable marker; with shift, four times as far. */
  readonly step = input(10);
  /** `oxMapMarkerContent` as an input, for a wrapper that passes its own content on. */
  readonly contentTemplate = input<TemplateRef<MapMarkerContext> | null>(null);

  /** A drag begins. */
  readonly onDragStart = output<LngLat>();
  /** A move is done: the pointer let go, or an arrow key moved it. */
  readonly onDragEnd = output<LngLat>();

  private readonly content = contentChild(OxMapMarkerContent);
  protected readonly ownContent = computed(() => this.contentTemplate() ?? this.content()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly dragState = signal(false);
  /** Being dragged now. */
  readonly dragging = this.dragState.asReadonly();

  private readonly ref = inject(OX_MAP);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly marker = signal<Marker | null>(null);

  constructor() {
    super();
    effect((onCleanup) => {
      const map = this.ref.map();
      const anchor = this.anchor();
      const offset = this.offset();
      if (!map) return;
      const marker = untracked(
        () => new Marker({ element: this.element, anchor, offset: [offset[0], offset[1]] as PointLike, draggable: this.draggable() }),
      );
      const at = (): LngLat => [marker.getLngLat().lng, marker.getLngLat().lat];
      marker.on('dragstart', () => {
        this.dragState.set(true);
        this.onDragStart.emit(at());
      });
      marker.on('drag', () => this.position.set(at()));
      marker.on('dragend', () => {
        this.dragState.set(false);
        this.position.set(at());
        this.onDragEnd.emit(at());
      });
      marker.setLngLat([...untracked(() => this.position())] as [number, number]).addTo(map);
      this.marker.set(marker);
      onCleanup(() => {
        marker.remove();
        this.marker.set(null);
      });
    });
    effect(() => {
      const [lng, lat] = this.position();
      const marker = this.marker();
      const now = marker?.getLngLat();
      if (marker && (now?.lng !== lng || now?.lat !== lat)) marker.setLngLat([lng, lat]);
    });
    effect(() => {
      const draggable = this.draggable();
      this.marker()?.setDraggable(draggable);
    });
  }

  /** Arrow keys move a draggable marker by `step` pixels. */
  protected onKey(event: KeyboardEvent): void {
    const map = this.ref.map();
    if (!this.draggable() || !map || event.target !== this.element) return;
    const dx = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    const dy = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const size = this.step() * (event.shiftKey ? 4 : 1);
    const at = map.project(this.position() as [number, number]);
    const moved = map.unproject([at.x + dx * size, at.y + dy * size]);
    this.position.set([moved.lng, moved.lat]);
    this.onDragEnd.emit([moved.lng, moved.lat]);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'marker']));
  }

  private readTexts(): Readonly<Record<keyof typeof MAP_MARKER_TRANSLATION_KEYS, string>> {
    return readMapTexts(this.config.translation, MAP_MARKER_TRANSLATION_KEYS, { label: 'Marker', draggable: 'Move it with the arrow keys.' }, ['label', 'draggable']);
  }
}
