import { CdkTrapFocus } from '@angular/cdk/a11y';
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
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import {
  LIGHTBOX_DOUBLE_TAP_MS,
  LIGHTBOX_IDLE_MS,
  LIGHTBOX_INTERVALS,
  LIGHTBOX_MAX_ZOOM,
  type LightboxItem,
  advanceTo,
  clamp,
  clampZoom,
  lightboxKey,
  nativeZoom,
  nextInterval,
  pinchZoom,
  swipeFade,
  swipeOffset,
  swipeOutcome,
  zoomPercent,
} from './lightbox-model';
import { LightboxStyle } from './lightbox-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface LightboxPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  button?: Record<string, unknown>;
  title?: Record<string, unknown>;
  counter?: Record<string, unknown>;
  zoom?: Record<string, unknown>;
  spacer?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  body?: Record<string, unknown>;
  player?: Record<string, unknown>;
  stage?: Record<string, unknown>;
  frame?: Record<string, unknown>;
  pictures?: Record<string, unknown>;
  photo?: Record<string, unknown>;
  nav?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  info?: Record<string, unknown>;
  caption?: Record<string, unknown>;
  keys?: Record<string, unknown>;
}

/**
 * The texts of `ox-lightbox`: keys of Optimus's `translation`. The spoken ones are under `aria`
 * (`label` has `{name}`, `interval` has `{seconds}`); the visible ones are top-level (`position`
 * has `{position}` and `{total}`, `zoom` has `{percent}`, `seconds` has `{seconds}`).
 */
export const LIGHTBOX_TRANSLATION_KEYS = {
  label: 'oxLightboxLabel',
  close: 'oxLightboxClose',
  previous: 'oxLightboxPrevious',
  next: 'oxLightboxNext',
  zoomIn: 'oxLightboxZoomIn',
  zoomOut: 'oxLightboxZoomOut',
  details: 'oxLightboxDetails',
  slideshow: 'oxLightboxSlideshow',
  stopSlideshow: 'oxLightboxStopSlideshow',
  interval: 'oxLightboxInterval',
  toggleInfo: 'oxLightboxToggleInfo',
  position: 'oxLightboxPosition',
  zoom: 'oxLightboxZoom',
  seconds: 'oxLightboxSeconds',
  keys: 'oxLightboxKeys',
} as const;
type TextKey = keyof typeof LIGHTBOX_TRANSLATION_KEYS;
const SPOKEN: ReadonlySet<TextKey> = new Set(['label', 'close', 'previous', 'next', 'zoomIn', 'zoomOut', 'details', 'slideshow', 'stopSlideshow', 'interval', 'toggleInfo']);
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  label: 'Preview of {name}',
  close: 'Close (Esc)',
  previous: 'Previous',
  next: 'Next',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  details: 'Details',
  slideshow: 'Slideshow (P)',
  stopSlideshow: 'Stop the slideshow (P)',
  interval: 'Every {seconds} seconds — change',
  toggleInfo: 'Info (I)',
  position: '{position} of {total}',
  zoom: '{percent}%',
  seconds: '{seconds} s',
  keys: '← → previous/next · wheel, pinch or + − zoom · double-click 1:1 · 0 fit · drag to pan · P slideshow · I info · Esc closes',
};

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** What a media template draws from: the item, and whether its full picture has loaded. */
export interface LightboxMediaView {
  readonly item: LightboxItem;
  readonly index: number;
  /** The item's full picture has loaded (a small `thumb` shows until then). */
  readonly loaded: boolean;
  /** Call when the full picture has loaded, so the thumbnail fades out. */
  readonly markLoaded: () => void;
}
export interface LightboxMediaContext {
  readonly $implicit: LightboxMediaView;
}

/** What the other templates draw from: the item and where it stands. */
export interface LightboxView {
  readonly item: LightboxItem;
  readonly index: number;
  readonly count: number;
  /** The info panel is open. */
  readonly infoOpen: boolean;
  /** A slideshow runs. */
  readonly slideshow: boolean;
}
export interface LightboxContext {
  readonly $implicit: LightboxView;
}

/** Draws the picture inside the frame in place of the default (thumbnail, then full picture): artwork, an edited picture, a canvas. The frame, its zoom, pan and swipe stay the lightbox's. */
@Directive({ selector: 'ng-template[oxLightboxMedia]' })
export class OxLightboxMedia {
  readonly template = inject<TemplateRef<LightboxMediaContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLightboxMedia, context: unknown): context is LightboxMediaContext {
    void context;
    return true;
  }
}

/** Plays an item that is `playable` (a video, a recording) in place of the picture and its zoom. */
@Directive({ selector: 'ng-template[oxLightboxPlayer]' })
export class OxLightboxPlayer {
  readonly template = inject<TemplateRef<{ readonly $implicit: LightboxItem }>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLightboxPlayer, context: unknown): context is { readonly $implicit: LightboxItem } {
    void context;
    return true;
  }
}

/** Draws the info panel's content (the caption, metadata) in place of the default list of `details`. The panel and its toggle stay the lightbox's. */
@Directive({ selector: 'ng-template[oxLightboxInfo]' })
export class OxLightboxInfo {
  readonly template = inject<TemplateRef<LightboxContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLightboxInfo, context: unknown): context is LightboxContext {
    void context;
    return true;
  }
}

/** Draws the app's buttons at the end of the bar (at the bottom on a phone). */
@Directive({ selector: 'ng-template[oxLightboxActions]' })
export class OxLightboxActions {
  readonly template = inject<TemplateRef<LightboxContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLightboxActions, context: unknown): context is LightboxContext {
    void context;
    return true;
  }
}

const LIGHTBOX_INSTANCE = new InjectionToken<OxLightbox>('LIGHTBOX_INSTANCE');

/**
 * A full-window viewer for one item of a list, on a dark backdrop whatever the theme; `Galleria`'s
 * full screen has none of this:
 *
 * - Browse with ← and →, the arrows at the sides, Home and End, or a swipe; Esc, or a swipe down on
 *   a touch screen, closes, and the focus returns to where it was.
 * - Opening feels instant: the item's `thumb` shows at once and its `src` fades in over it; the
 *   next and previous pictures load ahead.
 * - Zoom with the wheel, a pinch, + and −, or a double click or tap (fit and 1:1, the picture's own
 *   pixels), drag to pan, 0 to fit; the zoom shows as a percentage of the real pixels.
 * - The bar, arrows and actions fade while the pointer rests and come back when it moves.
 * - A slideshow (`[(slideshow)]`, every `interval` seconds, P): pictures move on by themselves, a
 *   `playable` item when the app calls `advance()` at its end.
 * - I opens the info panel (`[(infoOpen)]`). Keys the lightbox does not use go on to the page.
 *
 * The media, the player, the info panel and the actions are slots.
 *
 * ```html
 * <ox-lightbox [items]="photos" [(index)]="at" [(open)]="viewing" />
 * ```
 */
@Component({
  selector: 'ox-lightbox',
  imports: [Bind, ButtonModule, CdkTrapFocus, NgTemplateOutlet, Tooltip],
  template: `
    <ng-template #tool let-icon="icon" let-label="label" let-click="click" let-active="active" let-disabled="disabled" let-wide="wide">
      <p-button
        type="button"
        size="small"
        [severity]="active ? 'primary' : 'secondary'"
        [text]="true"
        [rounded]="true"
        [icon]="'pi ' + icon"
        [styleClass]="cx('button', { active: active, wide: wide })"
        [ariaLabel]="label"
        [pTooltip]="label"
        tooltipPosition="bottom"
        [showDelay]="150"
        [attr.aria-pressed]="active === null || active === undefined ? null : active"
        [disabled]="disabled"
        (onClick)="click()"
      />
    </ng-template>

    @if (open() && current(); as item) {
      @let t = texts();
      @let v = view();
      <div
        [class]="rootClass()"
        [pBind]="ptm('root')"
        [class.ox-lightbox-idle]="idle()"
        [class.ox-lightbox-phone]="phone()"
        [class.ox-lightbox-with-panel]="showPanel()"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-label]="fill(t.label, { name: item.title })"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown)="onKey($event)"
        (pointermove)="wake()"
      >
        <div [class]="cx('bar')" [pBind]="ptm('bar')">
          <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-arrow-left', label: t.close, click: close }" />
          <span [class]="cx('title')" [pBind]="ptm('title')">{{ item.title }}</span>
          <span [class]="cx('counter')" [pBind]="ptm('counter')">{{ fill(t.position, { position: position(), total: items().length }) }}</span>
          <span [class]="cx('spacer')" [pBind]="ptm('spacer')"></span>
          @if (!playable()) {
            <span [class]="cx('zoom')" [pBind]="ptm('zoom')" aria-live="polite">{{ fill(t.zoom, { percent: percent() }) }}</span>
            <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-search-minus', label: t.zoomOut, click: zoomOut, disabled: zoom() <= 1, wide: true }" />
            <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-search-plus', label: t.zoomIn, click: zoomIn, disabled: zoom() >= maxZoom(), wide: true }" />
          }
          <ng-container
            [ngTemplateOutlet]="tool"
            [ngTemplateOutletContext]="{ icon: slideshow() ? 'pi-pause' : 'pi-play-circle', label: slideshow() ? t.stopSlideshow : t.slideshow, click: toggleSlideshow, active: slideshow() }"
          />
          @if (slideshow()) {
            <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-stopwatch', label: fill(t.interval, { seconds: interval() }), click: cycleInterval }" />
            <span [class]="cx('counter')" [pBind]="ptm('counter')">{{ fill(t.seconds, { seconds: interval() }) }}</span>
          }
          <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-info-circle', label: t.toggleInfo, click: toggleInfo, active: infoOpen() }" />
          <div [class]="cx('actions')" [pBind]="ptm('actions')">
            @if (ownActions(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" />
            }
          </div>
        </div>

        <div [class]="cx('body')" [pBind]="ptm('body')">
          @if (playable() && ownPlayer(); as player) {
            <div [class]="cx('player')" [pBind]="ptm('player')">
              <ng-container [ngTemplateOutlet]="player" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          } @else {
            <div
              [class]="cx('stage', { zoomed: zoom() > 1 })"
              [pBind]="ptm('stage')"
              [style.opacity]="fade()"
              (wheel)="onWheel($event)"
              (pointerdown)="onPointerDown($event)"
              (pointermove)="onPointerMove($event)"
              (pointerup)="onPointerUp($event)"
              (pointercancel)="onPointerUp($event)"
              (dblclick)="toggleZoom()"
            >
              <div #frame [class]="cx('frame', { moving: swipe().x !== 0 || swipe().y !== 0 })" [pBind]="ptm('frame')" [style.--ox-lightbox-ratio]="ratio()" [style.transform]="transform()">
                @if (ownMedia(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: mediaView() }" />
                } @else if (item.src || item.thumb) {
                  <span [class]="cx('pictures')" [pBind]="ptm('pictures')">
                    @if (item.thumb) {
                      <img [class]="cx('photo', { thumb: true })" [pBind]="ptm('photo')" [src]="item.thumb" alt="" draggable="false" />
                    }
                    @if (item.src) {
                      <img [class]="cx('photo', { loaded: !item.thumb || mediaView().loaded })" [pBind]="ptm('photo')" [src]="item.src" [alt]="item.alt ?? item.title" draggable="false" (load)="markLoaded(item.id)" />
                    }
                  </span>
                }
              </div>
            </div>
          }
          @if (position() > 1) {
            <span [class]="cx('nav', { side: 'prev' })" [pBind]="ptm('nav')">
              <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-chevron-left', label: t.previous, click: goPrevious }" />
            </span>
          }
          @if (position() < items().length) {
            <span [class]="cx('nav', { side: 'next' })" [pBind]="ptm('nav')">
              <ng-container [ngTemplateOutlet]="tool" [ngTemplateOutletContext]="{ icon: 'pi-chevron-right', label: t.next, click: goNext }" />
            </span>
          }

          @if (infoOpen()) {
            <aside [class]="cx('panel')" [pBind]="ptm('panel')" [attr.aria-label]="t.details">
              @if (ownInfo(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" />
              } @else {
                @if (item.details?.length) {
                  <dl [class]="cx('info')" [pBind]="ptm('info')">
                    @for (row of item.details; track row.label) {
                      <dt>{{ row.label }}</dt>
                      <dd>{{ row.value }}</dd>
                    }
                  </dl>
                }
                @if (item.caption) {
                  <p [class]="cx('caption')" [pBind]="ptm('caption')">{{ item.caption }}</p>
                }
              }
              <p [class]="cx('keys')" [pBind]="ptm('keys')">{{ t.keys }}</p>
            </aside>
          }
        </div>
      </div>
    }
  `,
  providers: [LightboxStyle, { provide: LIGHTBOX_INSTANCE, useExisting: OxLightbox }, { provide: PARENT_INSTANCE, useExisting: OxLightbox }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('host')", '(document:keydown)': 'onStrayKey($event)' },
  hostDirectives: [Bind],
})
export class OxLightbox extends BaseComponent<LightboxPassThrough> {
  componentName = 'OxLightbox';
  $pcOxLightbox: OxLightbox | undefined = inject(LIGHTBOX_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(LightboxStyle);

  /** What it browses: pictures, each with its size and addresses. */
  readonly items = input<readonly LightboxItem[]>([]);
  /** The position of the item shown; two-way. */
  readonly index = model(0);
  /** Whether the viewer is shown; two-way. */
  readonly open = model(false);
  /** Whether the info panel is open; two-way. */
  readonly infoOpen = model(true);
  /** Whether a slideshow runs; two-way. It stops when the viewer closes. */
  readonly slideshow = model(false);
  /** Seconds a picture stays in a slideshow; two-way. */
  readonly interval = model(5);
  /** The seconds the interval button steps through. */
  readonly intervals = input<readonly number[]>(LIGHTBOX_INTERVALS);
  /** The most the picture zooms, as a multiple of the fit. */
  readonly maxZoom = input(LIGHTBOX_MAX_ZOOM);
  /** The media query under which the viewer takes its phone layout: edge to edge, the actions at the bottom, the info a sheet. */
  readonly phoneQuery = input('(max-width: 47.99rem)');
  /**
   * A class added to the viewer to turn the colours of Optimus controls inside it dark (an app's
   * dark surface), so fields in an info panel read on the dark backdrop in a light theme.
   */
  readonly darkClass = input<string | null>(null);

  /** `oxLightboxMedia` as an input, for a wrapper that passes its own content on. */
  readonly mediaTemplate = input<TemplateRef<LightboxMediaContext> | null>(null);
  /** `oxLightboxPlayer` as an input. */
  readonly playerTemplate = input<TemplateRef<{ readonly $implicit: LightboxItem }> | null>(null);
  /** `oxLightboxInfo` as an input. */
  readonly infoTemplate = input<TemplateRef<LightboxContext> | null>(null);
  /** `oxLightboxActions` as an input. */
  readonly actionsTemplate = input<TemplateRef<LightboxContext> | null>(null);

  /** The viewer closed (Escape, the close button, a swipe down). */
  readonly onClose = output<void>();

  private readonly mediaSlot = contentChild(OxLightboxMedia);
  private readonly playerSlot = contentChild(OxLightboxPlayer);
  private readonly infoSlot = contentChild(OxLightboxInfo);
  private readonly actionsSlot = contentChild(OxLightboxActions);
  protected readonly ownMedia = computed(() => this.mediaTemplate() ?? this.mediaSlot()?.template ?? null);
  protected readonly ownPlayer = computed(() => this.playerTemplate() ?? this.playerSlot()?.template ?? null);
  protected readonly ownInfo = computed(() => this.infoTemplate() ?? this.infoSlot()?.template ?? null);
  protected readonly ownActions = computed(() => this.actionsTemplate() ?? this.actionsSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly fill = fill;

  protected readonly zoom = signal(1);
  protected readonly pan = signal({ x: 0, y: 0 });
  /** A swipe in progress: how far the picture follows the finger. */
  protected readonly swipe = signal({ x: 0, y: 0 });
  /** The pointer has rested: the chrome fades. */
  readonly idle = signal(false);
  /** Under `phoneQuery`. */
  readonly phone = signal(false);
  /** The ids whose full picture has loaded. */
  private readonly loaded = signal<ReadonlySet<string>>(new Set());
  private readonly frameRef = viewChild<ElementRef<HTMLElement>>('frame');
  private readonly frameWidth = signal(0);
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private gesture: { kind: 'pan' | 'swipe' | 'pinch'; x: number; y: number; panX: number; panY: number; distance: number; zoom: number } | null = null;
  private lastTap = 0;
  private returnFocus: HTMLElement | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private slideTimer: ReturnType<typeof setTimeout> | undefined;

  protected rootClass(): string {
    return `${this.cx('root') ?? ''} ${this.darkClass() ?? ''}`.trim();
  }

  /** The item shown. */
  readonly current = computed(() => {
    const items = this.items();
    return items.length ? items[clamp(this.index(), 0, items.length - 1)] : null;
  });
  /** The 1-based position of the item shown. */
  readonly position = computed(() => clamp(this.index(), 0, Math.max(0, this.items().length - 1)) + 1);
  protected readonly playable = computed(() => !!this.current()?.playable && !!this.ownPlayer());
  protected readonly showPanel = computed(() => this.open() && this.infoOpen());
  protected readonly ratio = computed(() => {
    const item = this.current();
    return item ? item.width / Math.max(1, item.height) : 1;
  });
  protected readonly transform = computed(() => `translate(${this.pan().x + this.swipe().x}px, ${this.pan().y + this.swipe().y}px) scale(${this.zoom()})`);
  protected readonly percent = computed(() => zoomPercent(this.zoom(), this.frameWidth(), this.current()?.width ?? 0));
  protected readonly fade = computed(() => swipeFade(this.swipe().y));
  protected readonly view = computed<LightboxView>(() => ({ item: this.current() as LightboxItem, index: this.index(), count: this.items().length, infoOpen: this.infoOpen(), slideshow: this.slideshow() }));
  protected readonly mediaView = computed<LightboxMediaView>(() => {
    const item = this.current() as LightboxItem;
    return { item, index: this.index(), loaded: this.loaded().has(item.id), markLoaded: () => this.markLoaded(item.id) };
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    // A new item starts unzoomed, and its neighbours load ahead.
    effect(() => {
      this.index();
      untracked(() => {
        this.resetZoom();
        this.preloadAround();
        this.scheduleSlide();
      });
    });
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.returnFocus = document.activeElement as HTMLElement | null;
          this.wake();
        });
      } else {
        untracked(() => this.slideshow.set(false));
        if (this.returnFocus) {
          const target = this.returnFocus;
          this.returnFocus = null;
          queueMicrotask(() => target.focus({ preventScroll: true }));
        }
      }
    });
    effect(() => {
      this.slideshow();
      this.interval();
      untracked(() => this.scheduleSlide());
    });
    // The fitted frame's width, for the zoom percentage and 1:1.
    effect((onCleanup) => {
      const frame = this.frameRef()?.nativeElement;
      if (!frame || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.frameWidth.set(frame.offsetWidth));
      observer.observe(frame);
      onCleanup(() => observer.disconnect());
    });
    effect((onCleanup) => {
      if (typeof matchMedia !== 'function') return;
      const query = matchMedia(this.phoneQuery());
      const update = () => this.phone.set(query.matches);
      untracked(update);
      query.addEventListener('change', update);
      onCleanup(() => query.removeEventListener('change', update));
    });
    destroyRef.onDestroy(() => {
      clearTimeout(this.idleTimer);
      clearTimeout(this.slideTimer);
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host']));
  }

  /** Closes the viewer. */
  close = (): void => {
    this.open.set(false);
    this.onClose.emit();
  };

  /** The next item, round to the first in a slideshow; for the app to call when a `playable` item ends. */
  advance(): void {
    const next = advanceTo(this.index(), this.items().length, this.slideshow());
    if (next !== null) this.index.set(next);
    else this.slideshow.set(false);
  }

  /** Moves `by` items, kept in range. */
  go(by: number): void {
    const count = this.items().length;
    if (count === 0) return;
    this.index.set(clamp(this.index() + by, 0, count - 1));
  }

  protected goPrevious = (): void => this.go(-1);
  protected goNext = (): void => this.go(1);
  protected zoomIn = (): void => this.zoomBy(1.25);
  protected zoomOut = (): void => this.zoomBy(0.8);
  protected toggleInfo = (): void => this.infoOpen.set(!this.infoOpen());
  protected toggleSlideshow = (): void => this.slideshow.set(!this.slideshow());
  protected cycleInterval = (): void => this.interval.set(nextInterval(this.interval(), this.intervals()));

  private scheduleSlide(): void {
    clearTimeout(this.slideTimer);
    if (!this.slideshow() || !this.open()) return;
    // A playable item moves on when it ends (`advance()`), not on the clock.
    if (this.playable() && this.current()?.playable) return;
    this.slideTimer = setTimeout(() => this.advance(), this.interval() * 1000);
  }

  private preloadAround(): void {
    const items = this.items();
    const index = this.index();
    for (const neighbour of [items[index + 1], items[index - 1]]) {
      if (neighbour?.src && (neighbour.preload ?? !neighbour.playable)) {
        const image = new Image();
        image.decoding = 'async';
        image.src = neighbour.src;
      }
    }
  }

  protected markLoaded(id: string): void {
    if (this.loaded().has(id)) return;
    this.loaded.update((set) => new Set(set).add(id));
  }

  /** The pointer moved: show the chrome, and fade it again when it rests. */
  protected wake(): void {
    this.idle.set(false);
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.idle.set(true), LIGHTBOX_IDLE_MS);
  }

  // Zoom and pan

  protected zoomBy(factor: number): void {
    this.setZoom(this.zoom() * factor);
  }

  private setZoom(value: number): void {
    const next = clampZoom(value, this.maxZoom());
    this.zoom.set(next);
    if (next === 1) this.pan.set({ x: 0, y: 0 });
  }

  /** Fits the picture again. */
  resetZoom(): void {
    this.zoom.set(1);
    this.pan.set({ x: 0, y: 0 });
  }

  /** Fit and the picture's own pixels (or twice the fit, for a picture smaller than the window). */
  protected toggleZoom(): void {
    if (this.zoom() > 1) return this.resetZoom();
    const item = this.current();
    this.setZoom(nativeZoom(this.frameWidth(), item?.width ?? 0));
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoomBy(event.deltaY < 0 ? 1.2 : 1 / 1.2);
  }

  protected onPointerDown(event: PointerEvent): void {
    this.wake();
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.gesture = { kind: 'pinch', x: 0, y: 0, panX: this.pan().x, panY: this.pan().y, distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: this.zoom() };
      this.swipe.set({ x: 0, y: 0 });
      return;
    }
    const kind = this.zoom() > 1 ? 'pan' : event.pointerType === 'mouse' ? null : 'swipe';
    this.gesture = kind ? { kind, x: event.clientX, y: event.clientY, panX: this.pan().x, panY: this.pan().y, distance: 0, zoom: this.zoom() } : null;
  }

  protected onPointerMove(event: PointerEvent): void {
    this.wake();
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = this.gesture;
    if (!gesture) return;
    if (gesture.kind === 'pinch' && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.setZoom(pinchZoom(gesture.zoom, gesture.distance, Math.hypot(a.x - b.x, a.y - b.y)));
    } else if (gesture.kind === 'pan') {
      this.pan.set({ x: gesture.panX + event.clientX - gesture.x, y: gesture.panY + event.clientY - gesture.y });
    } else if (gesture.kind === 'swipe') {
      this.swipe.set(swipeOffset(event.clientX - gesture.x, event.clientY - gesture.y));
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    const gesture = this.gesture;
    if (gesture?.kind === 'swipe') {
      const { x, y } = this.swipe();
      this.swipe.set({ x: 0, y: 0 });
      const outcome = swipeOutcome(x, y);
      if (outcome === 'next') this.go(1);
      else if (outcome === 'previous') this.go(-1);
      else if (outcome === 'close') this.close();
      else if (outcome === 'tap' && event.pointerType !== 'mouse') {
        // A double tap zooms, as a double click does.
        const now = performance.now();
        if (now - this.lastTap < LIGHTBOX_DOUBLE_TAP_MS) {
          this.toggleZoom();
          this.lastTap = 0;
        } else this.lastTap = now;
      }
    }
    if (this.pointers.size < 2 && gesture?.kind === 'pinch') this.gesture = null;
    if (this.pointers.size === 0) this.gesture = null;
  }

  // Keys

  /**
   * A key while focus has fallen to the page (the element that had it went away: a closed editor, a
   * removed button): the viewer still answers it. A key in a dialog over it does not.
   */
  protected onStrayKey(event: KeyboardEvent): void {
    if (!this.open() || event.defaultPrevented) return;
    // Its target, not where focus is now: an overlay that closes on this very key (a picker's
    // Esc) drops focus to the page while the key is still on its way up.
    if (event.target !== document.body && event.target !== document.documentElement) return;
    this.onKey(event);
  }

  protected onKey(event: KeyboardEvent): void {
    this.wake();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const zoomed = this.zoom() > 1;
    const action = lightboxKey(event.key, zoomed);
    if (!action) return;
    switch (action.kind) {
      case 'escape':
        if (this.slideshow()) this.slideshow.set(false);
        else this.close();
        break;
      case 'step':
        this.go(action.by);
        break;
      case 'pan':
        this.pan.update((pan) => ({ x: pan.x + action.x, y: pan.y + action.y }));
        break;
      case 'zoom':
        this.zoomBy(action.factor);
        break;
      case 'fit':
        this.resetZoom();
        break;
      case 'native':
        if (!zoomed) this.toggleZoom();
        break;
      case 'first':
        this.index.set(0);
        break;
      case 'last':
        this.index.set(Math.max(0, this.items().length - 1));
        break;
      case 'info':
        this.toggleInfo();
        break;
      case 'slideshow':
        this.toggleSlideshow();
        break;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = (SPOKEN.has(key) ? aria : translation)[LIGHTBOX_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}
