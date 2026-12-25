import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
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
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type LngLat, type LngLatBox, MAP_CONTROLLER } from 'optimus-ext/geo';
import { OX_MAP_CONFIG } from 'optimus-ext/maplibre-config';
import { type BasemapParts, type MapBasemap, MapLibreController, NO_BASEMAP_PARTS, OX_MAP, type OxMapRef, basemapPartsOf, basemapStyle, observeTheme, resolveCssColor, swapBasemap } from 'optimus-ext/maplibre';
import { Map as MapLibreMap, type MapMouseEvent, type MapOptions, type MapTouchEvent, setWorkerUrl } from 'maplibre-gl';
import { map as mapTo } from 'rxjs';
import { LONG_PRESS_MS, type MapPick, type MapView, roundView, sameView } from './map-model';
import { MapStyle } from './map-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  canvas?: Record<string, unknown>;
  overlay?: Record<string, unknown>;
  corners?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  notice?: Record<string, unknown>;
}

/** The texts of `ox-map`: `basemapFailed` and `unsupported` top-level in Optimus's `translation`, `label` (spoken) under `translation.aria`. */
export const MAP_TRANSLATION_KEYS = { label: 'oxMapLabel', basemapFailed: 'oxMapBasemapFailed', unsupported: 'oxMapUnsupported' } as const;
type TextKey = keyof typeof MAP_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  label: 'Map',
  basemapFailed: 'The basemap could not be loaded.',
  unsupported: 'This browser cannot draw the map.',
};

/** Why the map shows a notice, and the text it would show. */
export interface MapNotice {
  readonly reason: 'basemapFailed' | 'unsupported';
  readonly text: string;
}
export interface MapNoticeContext {
  readonly $implicit: MapNotice;
}

/** Draws the notice shown when the basemap does not load or the browser has no WebGL. */
@Directive({ selector: 'ng-template[oxMapNotice]' })
export class OxMapNotice {
  readonly template = inject<TemplateRef<MapNoticeContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapNotice, context: unknown): context is MapNoticeContext {
    void context;
    return true;
  }
}

const MAP_INSTANCE = new InjectionToken<OxMap>('MAP_INSTANCE');
const GROUND = 'ox-ground';
/** A basemap style that has not answered by then counts as failed; it is still drawn if it comes. */
const STYLE_TIMEOUT_MS = 8000;

/** Narrower than this the map's credit starts folded, as a button. */
const NARROW_PX = 480;

let stylesheetLinked = false;
let workerSet = false;

/**
 * A MapLibre map with Optimus's look. Give it a basemap (a style URL, a style object, or one or more
 * tile URLs) and put parts inside: layers, markers and controls find the map by themselves. A part
 * with `oxCorner="top-right"` (`top-left`, `top`, `bottom-left`, `bottom`, `bottom-right`) goes to
 * that corner, the rest lies over the map. Everything drawn on it stays when the basemap changes,
 * and a basemap that fails leaves the data on a plain ground. For what it does not offer, `map` is
 * the MapLibre map itself.
 *
 * ```html
 * <ox-map [basemap]="styleUrl" [(camera)]="camera" (onMapClick)="pick($event)">
 *   <ox-map-markers [items]="places" />
 *   <ox-map-controls oxCorner="top-right" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <!-- Inline: MapLibre's stylesheet makes its container relative, without a height, and it beats ours where Optimus is in a CSS layer. -->
    <div #canvas style="position: absolute; inset: 0" [class]="cx('canvas')" [pBind]="ptm('canvas')"></div>
    <div [class]="cx('overlay')" [pBind]="ptm('overlay')"><ng-content /></div>
    <div [class]="cx('corners')" [pBind]="ptm('corners')">
      <div [class]="cx('corner', { at: 'top-left' })" [pBind]="ptm('corner')"><ng-content select="[oxCorner=top-left]" /></div>
      <div [class]="cx('corner', { at: 'top' })" [pBind]="ptm('corner')">
        <ng-content select="[oxCorner=top]" />
        @if (notice(); as notice) {
          <div role="status">
            @if (ownNotice(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: notice }" />
            } @else {
              <div [class]="cx('notice')" [pBind]="ptm('notice')">{{ notice.text }}</div>
            }
          </div>
        }
      </div>
      <div [class]="cx('corner', { at: 'top-right' })" [pBind]="ptm('corner')"><ng-content select="[oxCorner=top-right]" /></div>
      <div [class]="cx('corner', { at: 'bottom-left' })" [pBind]="ptm('corner')"><ng-content select="[oxCorner=bottom-left]" /></div>
      <div [class]="cx('corner', { at: 'bottom' })" [pBind]="ptm('corner')"><ng-content select="[oxCorner=bottom]" /></div>
      <div [class]="cx('corner', { at: 'bottom-right' })" [pBind]="ptm('corner')"><ng-content select="[oxCorner=bottom-right]" /></div>
    </div>
  `,
  providers: [
    MapStyle,
    { provide: MAP_INSTANCE, useExisting: OxMap },
    { provide: PARENT_INSTANCE, useExisting: OxMap },
    { provide: OX_MAP, useExisting: OxMap },
    { provide: MAP_CONTROLLER, useFactory: () => inject(OxMap).controller },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[attr.data-map-settled]': "settled() ? '' : null", 'data-map-frame': '' },
  hostDirectives: [Bind],
})
export class OxMap extends BaseComponent<MapPassThrough> implements OxMapRef {
  componentName = 'OxMap';
  $pcOxMap: OxMap | undefined = inject(MAP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapStyle);

  /** What the map is drawn on: a style URL, a style object, a tile URL, an array of tile URLs (servers with the same tiles), or `{ tiles, attribution, … }`. `null` is a plain ground. */
  readonly basemap = input<MapBasemap | null>(null);
  /** Where the map looks; two-way. It follows the map once it rests, and moves it when you set it. */
  readonly camera = model<MapView | null>(null);
  /** The area to open on, `[[west, south], [east, north]]`, when there is no `camera`; read once. */
  readonly bounds = input<LngLatBox | null>(null);
  /** Further MapLibre options (`minZoom`, `maxBounds`, `projection` …); read once, when the map is made. */
  readonly options = input<Partial<Omit<MapOptions, 'container' | 'style'>>>({});
  /** `false` is a picture: no dragging, zooming or keys. Read once. */
  readonly interactive = input(true, { transform: booleanAttribute });
  /** No frame and the full height of its container, for a map that is the page. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** The pointer over the map (`crosshair` while a tool is on), any CSS cursor. */
  readonly cursor = input<string | null>(null);
  /** The map's accessible name (already translated). */
  readonly ariaLabel = input<string | null>(null);
  /** `oxMapNotice` as an input, for a wrapper that passes its own content on. */
  readonly noticeTemplate = input<TemplateRef<MapNoticeContext> | null>(null);

  /** The map can be drawn on; carries the MapLibre map. */
  readonly onReady = output<MapLibreMap>();
  /** A click or tap on the map. */
  readonly onMapClick = output<MapPick>();
  /** A double click on the map. */
  readonly onMapDoubleClick = output<MapPick>();
  /** A right click, or a long press on a touch screen: "what's here?". */
  readonly onMapContext = output<MapPick>();
  /** The basemap did not load. */
  readonly onBasemapError = output<void>();

  private readonly mapState = signal<MapLibreMap | null>(null);
  readonly map = this.mapState.asReadonly();
  readonly controller = new MapLibreController();
  private readonly settledState = signal(false);
  readonly settled = this.settledState.asReadonly();
  private readonly failure = signal<MapNotice['reason'] | null>(null);

  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private readonly noticeChild = contentChild(OxMapNotice);
  protected readonly ownNotice = computed(() => this.noticeTemplate() ?? this.noticeChild()?.template ?? null);
  private readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly notice = computed<MapNotice | null>(() => {
    const reason = this.failure();
    return reason ? { reason, text: this.texts()[reason] } : null;
  });

  private readonly mapConfig = inject(OX_MAP_CONFIG);
  private readonly destroy = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly parts = signal<BasemapParts>(NO_BASEMAP_PARTS);
  private readonly asked = signal<string | null>(null);
  private readonly idle = signal(false);
  /** A basemap was asked for and is not on the map yet. */
  private readonly waiting = signal(false);
  /** The camera the map itself told last: not an order, or it would cut short a move that began since. */
  private readonly reported = signal<MapView | null>(null);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    super();
    afterNextRender(() => this.start());
    effect(() => {
      const basemap = this.basemap();
      const map = this.mapState();
      if (map) untracked(() => this.show(map, basemap));
    });
    effect(() => {
      const view = this.camera();
      const map = this.mapState();
      if (map && view && view !== untracked(this.reported)) untracked(() => this.goTo(map, view));
    });
    effect(() => {
      const cursor = this.cursor();
      const map = this.mapState();
      if (map) map.getCanvas().style.cursor = cursor ?? '';
    });
    effect(() => this.mapState()?.getCanvas().setAttribute('aria-label', this.ariaLabel() ?? this.texts().label));
  }

  private start(): void {
    this.prepare();
    const container = this.canvas().nativeElement;
    const view = this.camera();
    const bounds = this.bounds();
    const interactive = this.interactive();
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        attributionControl: { compact: true },
        // Overzoomed vector tiles are scaled, not sliced: a sliced tile keeps only the source layers
        // of the style it was cut for, so a layer added after a basemap swap would draw nothing.
        zoomLevelsToOverscale: undefined,
        ...this.options(),
        container,
        interactive,
        style: { version: 8, sources: {}, layers: [{ id: GROUND, type: 'background', paint: { 'background-color': this.ground() } }] },
        ...(view ? { center: [view.center[0], view.center[1]] as [number, number], zoom: view.zoom, bearing: view.bearing ?? 0, pitch: view.pitch ?? 0 } : {}),
        ...(!view && bounds ? { bounds: [...bounds[0], ...bounds[1]] as [number, number, number, number] } : {}),
      });
    } catch {
      this.failure.set('unsupported');
      return;
    }
    const resize = new ResizeObserver(() => {
      map.resize();
      // A new size empties the canvas: draw in the same frame, or a map that grows beside a folding panel flickers.
      if (map.isStyleLoaded()) map.redraw();
    });
    resize.observe(container);
    this.destroy.onDestroy(() => {
      clearTimeout(this.timer());
      resize.disconnect();
      this.mapState.set(null);
      map.remove();
    });
    observeTheme(this.destroy, () => {
      if (map.getLayer(GROUND)) map.setPaintProperty(GROUND, 'background-color', this.ground());
    });
    this.controller.attach(map);
    this.listen(map);
    // The credit opens unfolded; on a narrow map that is two lines over the controls, so it starts as its button.
    if (container.clientWidth < NARROW_PX) this.foldCredit(map, container);
    map.once('load', () => {
      this.mapState.set(map);
      this.onReady.emit(map);
    });
  }

  /** MapLibre unfolds the credit once there is one, which is after the first source, not at the start. */
  private foldCredit(map: MapLibreMap, container: HTMLElement): void {
    const fold = (): void => {
      const credit = container.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show');
      if (!credit) return;
      credit.classList.remove('maplibregl-compact-show');
      credit.removeAttribute('open');
      map.off('sourcedata', fold);
      map.off('styledata', fold);
    };
    map.on('sourcedata', fold);
    map.on('styledata', fold);
  }

  /** MapLibre's worker and stylesheet, once for the whole app. */
  private prepare(): void {
    const { workerUrl, stylesheetUrl } = this.mapConfig;
    if (workerUrl && !workerSet) setWorkerUrl(workerUrl);
    workerSet ||= !!workerUrl;
    if (!stylesheetUrl || stylesheetLinked) return;
    stylesheetLinked = true;
    const link = this.document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheetUrl;
    this.document.head.appendChild(link);
  }

  private ground(): string {
    return resolveCssColor(this.host, getComputedStyle(this.host).backgroundColor);
  }

  private show(map: MapLibreMap, basemap: MapBasemap | null): void {
    const key = JSON.stringify(basemap);
    if (key === this.asked() || (this.asked() === null && !basemap)) return;
    this.asked.set(key);
    this.failure.set(null);
    this.setWaiting(true);
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.fail(), STYLE_TIMEOUT_MS));
    map.setStyle(basemap ? basemapStyle(basemap) : { version: 8, sources: {}, layers: [] }, {
      transformStyle: (current, next) => {
        const merged = swapBasemap(current, next, this.parts(), [GROUND]);
        this.parts.set(basemapPartsOf(next));
        clearTimeout(this.timer());
        this.failure.set(null);
        this.idle.set(false);
        map.once('styledata', () => this.setWaiting(false));
        return merged;
      },
    });
  }

  private fail(): void {
    clearTimeout(this.timer());
    this.setWaiting(false);
    this.failure.set('basemapFailed');
    this.onBasemapError.emit();
  }

  private goTo(map: MapLibreMap, view: MapView): void {
    const now = this.controller.camera();
    if (now && sameView(now, view)) return;
    map.jumpTo({ center: [view.center[0], view.center[1]], zoom: view.zoom, bearing: view.bearing ?? 0, pitch: view.pitch ?? 0 });
  }

  private listen(map: MapLibreMap): void {
    const setIdle = (idle: boolean) => (): void => {
      this.idle.set(idle);
      this.settle();
    };
    map.on('movestart', setIdle(false));
    map.on('dataloading', setIdle(false));
    map.on('idle', setIdle(true));
    map.on('moveend', () => {
      const center = map.getCenter();
      const view = roundView({ center: [center.lng, center.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() });
      if (sameView(view, this.camera())) return;
      this.reported.set(view);
      this.camera.set(view);
    });
    map.on('error', (event) => {
      // While a style is awaited an error without a source is the style's; later ones are a source's own.
      const source = (event as { readonly sourceId?: string }).sourceId;
      if (source ? this.parts().sources.has(source) && !map.isSourceLoaded(source) : this.waiting()) this.fail();
    });
    const pick = (event: MapMouseEvent | MapTouchEvent): MapPick => {
      const position: LngLat = [event.lngLat.lng, event.lngLat.lat];
      return { position, point: { x: event.point.x, y: event.point.y }, features: map.queryRenderedFeatures(event.point), originalEvent: event.originalEvent };
    };
    map.on('click', (event) => this.onMapClick.emit(pick(event)));
    map.on('dblclick', (event) => this.onMapDoubleClick.emit(pick(event)));
    let answered = 0;
    const context = (event: MapMouseEvent | MapTouchEvent): void => {
      // A phone may send a contextmenu for the press that was already answered.
      if (Date.now() - answered < 2 * LONG_PRESS_MS) return;
      answered = Date.now();
      this.onMapContext.emit(pick(event));
    };
    map.on('contextmenu', context);
    let press: ReturnType<typeof setTimeout> | undefined;
    const cancel = (): void => clearTimeout(press);
    map.on('touchstart', (event) => {
      cancel();
      if (event.points.length === 1) press = setTimeout(() => context(event), LONG_PRESS_MS);
    });
    for (const end of ['touchend', 'touchcancel', 'movestart'] as const) map.on(end, cancel);
    this.destroy.onDestroy(cancel);
  }

  private setWaiting(waiting: boolean): void {
    this.waiting.set(waiting);
    this.settle();
  }

  private settle(): void {
    this.settledState.set(this.idle() && !this.waiting() && this.mapState() !== null);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (key === 'label' ? aria : translation)[MAP_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return { label: read('label'), basemapFailed: read('basemapFailed'), unsupported: read('unsupported') };
  }
}
