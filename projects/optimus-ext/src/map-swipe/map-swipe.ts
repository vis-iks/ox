import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  DestroyRef,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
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
import type { LngLat, LngLatBox } from 'optimus-ext/geo';
import { OX_MAP_CONFIG } from 'optimus-ext/maplibre-config';
import { MapLibreController, OX_MAP } from 'optimus-ext/maplibre';
import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import { map } from 'rxjs';
import { CLEAR_SIDE, type SwipeSide, clampSplit, isClear, sameSide, sideStyle, splitAfterKey, splitAt } from './map-swipe-model';
import { MapSwipeStyle } from './map-swipe-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapSwipePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  map?: Record<string, unknown>;
  label?: Record<string, unknown>;
  divider?: Record<string, unknown>;
  handle?: Record<string, unknown>;
}

/** The text of `ox-map-swipe`: the divider's name is `aria.oxMapSwipeLabel` in Optimus's `translation`. */
export const MAP_SWIPE_TRANSLATION_KEYS = { label: 'oxMapSwipeLabel' } as const;
const DEFAULT_LABEL = 'Compare the two maps';

/** The two maps of a swipe, once they are made. */
export interface SwipeMaps {
  readonly left: MapLibreMap;
  readonly right: MapLibreMap;
}

/** What a label template draws from. */
export interface SwipeLabelContext {
  readonly $implicit: SwipeSide;
  readonly side: 'left' | 'right';
}

/** What a handle template draws from. */
export interface SwipeHandleContext {
  /** Where the divider is, 0 to 100. */
  readonly $implicit: number;
}

/** Draws a side's label (in place of its text) in the corner of that side. */
@Directive({ selector: 'ng-template[oxMapSwipeLabel]' })
export class OxMapSwipeLabel {
  readonly template = inject<TemplateRef<SwipeLabelContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapSwipeLabel, context: unknown): context is SwipeLabelContext {
    void context;
    return true;
  }
}

/** Draws the handle on the divider (in place of the round one with arrows). */
@Directive({ selector: 'ng-template[oxMapSwipeHandle]' })
export class OxMapSwipeHandle {
  readonly template = inject<TemplateRef<SwipeHandleContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapSwipeHandle, context: unknown): context is SwipeHandleContext {
    void context;
    return true;
  }
}

const MAP_SWIPE_INSTANCE = new InjectionToken<OxMapSwipe>('MAP_SWIPE_INSTANCE');

/**
 * Two maps of the same place with a divider to drag: streets against aerial, then and now, a map
 * with and without its layers. A side is a basemap, or `clear` to draw nothing so that what lies
 * under the swipe shows through.
 *
 * Inside `ox-map` it lies over that map (`follow`): both sides copy its camera and take no pointer,
 * so the page's map keeps every gesture, its controls and its layers, and only the divider is the
 * swipe's. On its own it makes two interactive maps that move together. The divider is a slider: arrows
 * move it (Shift for more), Home and End go to the edges.
 *
 * ```html
 * <ox-map [basemap]="streets">
 *   <ox-map-swipe [left]="{ clear: true, label: 'Streets' }" [right]="{ basemap: aerial, label: 'Aerial' }" [(split)]="split" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-swipe',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <!-- Inline, as in ox-map: MapLibre's stylesheet makes its container relative, without a height. -->
    <div #leftMap style="position: absolute; inset: 0" [class]="cx('map', { clear: isClear(left()) })" [pBind]="ptm('map')"></div>
    <div #rightMap style="position: absolute; inset: 0" [class]="cx('map', { clear: isClear(right()) })" [pBind]="ptm('map')" [style.clip-path]="'inset(0 0 0 ' + split() + '%)'"></div>
    @for (side of sides(); track side.name) {
      @if (side.side.label || ownLabel()) {
        <span [class]="cx('label', { side: side.name })" [pBind]="ptm('label')">
          @if (ownLabel(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: side.side, side: side.name }" />
          } @else {
            {{ side.side.label }}
          }
        </span>
      }
    }
    <div
      [class]="cx('divider')"
      [pBind]="ptm('divider')"
      role="slider"
      tabindex="0"
      [attr.aria-label]="ariaLabel() ?? label()"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="valueNow()"
      [attr.aria-valuetext]="valueNow() + '%'"
      [style.left.%]="split()"
      (pointerdown)="startDrag($event)"
      (keydown)="onKey($event)"
    >
      <span [class]="cx('handle')" [pBind]="ptm('handle')" aria-hidden="true">
        @if (ownHandle(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: split() }" />
        } @else {
          <i class="pi pi-arrows-h"></i>
        }
      </span>
    </div>
  `,
  providers: [MapSwipeStyle, { provide: MAP_SWIPE_INSTANCE, useExisting: OxMapSwipe }, { provide: PARENT_INSTANCE, useExisting: OxMapSwipe }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapSwipe extends BaseComponent<MapSwipePassThrough> {
  componentName = 'OxMapSwipe';
  $pcOxMapSwipe: OxMapSwipe | undefined = inject(MAP_SWIPE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapSwipeStyle);

  /** The left side: a basemap, or `clear` (no map: what is under shows through). */
  readonly left = input<SwipeSide>(CLEAR_SIDE);
  /** The right side, the one the divider uncovers. */
  readonly right = input<SwipeSide>(CLEAR_SIDE);
  /** Where the divider is, 0 to 100 (% from the left); two-way. */
  readonly split = model(50);
  /** A MapLibre map to lie over and copy the camera of; by default the `ox-map` this is in. Without either, the two maps are interactive and move together. */
  readonly follow = input<MapLibreMap | null>(null);
  /** Where its own maps open when not following: the centre. */
  readonly center = input<LngLat>([0, 20]);
  /** Where its own maps open when not following: the zoom. */
  readonly zoom = input(2);
  /** An area its own maps open on instead of `center` and `zoom`. */
  readonly bounds = input<LngLatBox | null>(null);
  /** The divider's accessible name (already translated). */
  readonly ariaLabel = input<string | null>(null);
  /** `oxMapSwipeLabel` as an input, for a wrapper that passes its own content on. */
  readonly labelTemplate = input<TemplateRef<SwipeLabelContext> | null>(null);
  /** `oxMapSwipeHandle` as an input, for a wrapper that passes its own content on. */
  readonly handleTemplate = input<TemplateRef<SwipeHandleContext> | null>(null);

  /** Both maps are made. */
  readonly onReady = output<SwipeMaps>();

  /** Both of its own maps move together; the controls (`ox-map-controls [map]`) drive the right one. */
  readonly controller = new MapLibreController();
  /** Whether it lies over a page's map instead of being the map. */
  readonly following = computed(() => !!this.follow() || !!this.outer);
  /** The two MapLibre maps, once made. */
  readonly maps = signal<SwipeMaps | null>(null);

  private readonly outer = inject(OX_MAP, { optional: true });
  private readonly mapConfig = inject(OX_MAP_CONFIG);
  private readonly doc = inject(DOCUMENT);
  private readonly destroy = inject(DestroyRef);
  private readonly frame = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly leftEl = viewChild.required<ElementRef<HTMLDivElement>>('leftMap');
  private readonly rightEl = viewChild.required<ElementRef<HTMLDivElement>>('rightMap');
  private readonly ownLabelDirective = contentChild(OxMapSwipeLabel);
  private readonly ownHandleDirective = contentChild(OxMapSwipeHandle);
  protected readonly ownLabel = computed(() => this.labelTemplate() ?? this.ownLabelDirective()?.template ?? null);
  protected readonly ownHandle = computed(() => this.handleTemplate() ?? this.ownHandleDirective()?.template ?? null);
  protected readonly label = toSignal(this.config.translationObserver.pipe(map(() => this.readLabel())), { initialValue: this.readLabel() });
  protected readonly valueNow = computed(() => Math.round(clampSplit(this.split())));
  protected readonly sides = computed(() => [
    { name: 'left' as const, side: this.left() },
    { name: 'right' as const, side: this.right() },
  ]);
  protected readonly isClear = isClear;

  /** What the maps were last given, to restyle only a side that changed. */
  private shown: { left: SwipeSide; right: SwipeSide } | null = null;
  private syncing = false;

  constructor() {
    super();
    // On its own: two maps, as soon as there is somewhere to put them.
    afterNextRender(() => {
      if (!this.following()) this.make(null);
    });
    // Over a map: two maps with its camera, once it is there; and again if the map it follows changes.
    effect(() => {
      const target = this.follow() ?? this.outer?.map() ?? null;
      if (!target) return;
      untracked(() => {
        if (!this.maps()) this.make(target);
      });
    });
    effect((onCleanup) => {
      const target = this.follow() ?? this.outer?.map() ?? null;
      const maps = this.maps();
      if (!target || !maps) return;
      const copy = (): void => this.copyCamera(target, maps);
      copy();
      target.on('move', copy);
      onCleanup(() => target.off('move', copy));
    });
    effect(() => {
      const left = this.left();
      const right = this.right();
      untracked(() => this.restyle(left, right));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected startDrag(event: PointerEvent): void {
    const divider = event.currentTarget as HTMLElement;
    divider.setPointerCapture?.(event.pointerId);
    const move = (e: PointerEvent): void => this.split.set(splitAt(e.clientX, this.frame.getBoundingClientRect()));
    const up = (): void => {
      divider.removeEventListener('pointermove', move);
      divider.removeEventListener('pointerup', up);
      divider.removeEventListener('pointercancel', up);
    };
    divider.addEventListener('pointermove', move);
    divider.addEventListener('pointerup', up);
    divider.addEventListener('pointercancel', up);
  }

  protected onKey(event: KeyboardEvent): void {
    const next = splitAfterKey(event.key, event.shiftKey, this.split());
    if (next === null) return;
    event.preventDefault();
    this.split.set(next);
  }

  private make(target: MapLibreMap | null): void {
    this.prepare();
    const left = this.left();
    const right = this.right();
    const bounds = this.bounds();
    const view = target
      ? { center: target.getCenter().toArray() as [number, number], zoom: target.getZoom(), bearing: target.getBearing(), pitch: target.getPitch() }
      : { center: [this.center()[0], this.center()[1]] as [number, number], zoom: this.zoom(), ...(bounds ? { bounds: [...bounds[0], ...bounds[1]] as [number, number, number, number] } : {}) };
    const options = { attributionControl: { compact: true } as const, interactive: !target, ...view };
    let maps: SwipeMaps;
    try {
      maps = {
        left: new MapLibreMap({ ...options, container: this.leftEl().nativeElement, style: sideStyle(left) }),
        right: new MapLibreMap({ ...options, container: this.rightEl().nativeElement, style: sideStyle(right) }),
      };
    } catch {
      return;
    }
    this.shown = { left, right };
    const resize = new ResizeObserver(() => {
      maps.left.resize();
      maps.right.resize();
    });
    resize.observe(this.frame);
    this.destroy.onDestroy(() => {
      resize.disconnect();
      this.maps.set(null);
      maps.left.remove();
      maps.right.remove();
    });
    this.controller.attach(maps.right);
    if (!target) {
      this.link(maps.left, maps.right);
      this.link(maps.right, maps.left);
    }
    let loaded = 0;
    const ready = (): void => {
      loaded += 1;
      if (loaded === 2) {
        this.maps.set(maps);
        this.onReady.emit(maps);
      }
    };
    maps.left.once('load', ready);
    maps.right.once('load', ready);
    if (target) this.maps.set(maps);
  }

  /** MapLibre's worker and stylesheet, as `ox-map` sets them: once for the app. */
  private prepare(): void {
    const { workerUrl, stylesheetUrl } = this.mapConfig;
    if (workerUrl) setWorkerUrl(workerUrl);
    if (!stylesheetUrl || this.doc.head.querySelector(`link[rel=stylesheet][href="${stylesheetUrl}"]`)) return;
    const link = this.doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheetUrl;
    this.doc.head.appendChild(link);
  }

  private copyCamera(from: MapLibreMap, maps: SwipeMaps): void {
    const center = from.getCenter();
    const camera = { center: [center.lng, center.lat] as [number, number], zoom: from.getZoom(), bearing: from.getBearing(), pitch: from.getPitch() };
    maps.left.jumpTo(camera);
    maps.right.jumpTo(camera);
  }

  /** Moving one moves the other (a flag stops the echo). */
  private link(from: MapLibreMap, to: MapLibreMap): void {
    from.on('move', () => {
      if (this.syncing) return;
      this.syncing = true;
      to.jumpTo({ center: from.getCenter(), zoom: from.getZoom(), bearing: from.getBearing(), pitch: from.getPitch() });
      this.syncing = false;
    });
  }

  /** A side that now draws another map gets its new style; the camera is left alone. */
  private restyle(left: SwipeSide, right: SwipeSide): void {
    const maps = this.maps() ?? null;
    const shown = this.shown;
    if (!maps || !shown) return;
    if (!sameSide(left, shown.left)) maps.left.setStyle(sideStyle(left));
    if (!sameSide(right, shown.right)) maps.right.setStyle(sideStyle(right));
    this.shown = { left, right };
  }

  private readLabel(): string {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const value = aria[MAP_SWIPE_TRANSLATION_KEYS.label];
    return typeof value === 'string' ? value : DEFAULT_LABEL;
  }
}
