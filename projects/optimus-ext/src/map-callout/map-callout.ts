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
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { type LngLat, MAP_CONTROLLER, type MapProjection, readMapTexts } from 'optimus-ext/geo';
import { map as mapTo } from 'rxjs';
import { type CalloutAlign, type CalloutPlacement, type CalloutSide, placeCallout } from './map-callout-model';
import { MapCalloutStyle } from './map-callout-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapCalloutPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  close?: Record<string, unknown>;
}

/** The text of `ox-map-callout`: the close button's name, spoken, so under `translation.aria`. */
export const MAP_CALLOUT_TRANSLATION_KEYS = { close: 'oxMapCalloutClose' } as const;

/** What the close button's template gets: its name and the way to close. */
export interface MapCalloutCloseContext {
  /** The button's name, already translated. */
  readonly $implicit: string;
  readonly close: () => void;
}

/** Draws the close button in place of the default one; call `close()` from it. */
@Directive({ selector: 'ng-template[oxMapCalloutClose]' })
export class OxMapCalloutClose {
  readonly template = inject<TemplateRef<MapCalloutCloseContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapCalloutClose, context: unknown): context is MapCalloutCloseContext {
    void context;
    return true;
  }
}

const MAP_CALLOUT_INSTANCE = new InjectionToken<OxMapCallout>('MAP_CALLOUT_INSTANCE');

interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * A card pinned to a point on a map with a tail that points at it: a speech bubble, a photo card, a
 * stop's title and text, whatever is projected into it. It is placed again whenever the camera moves
 * (and when its point moves, frame by frame), opens towards the middle, flips to the other side
 * when there is no room and is held inside the map (`placeCallout`). It looks like Optimus's popover;
 * `accent` colours its frame. With `closable` it has a close button and Esc closes
 * it; the page decides what closing does (`onClose`), `open` is two-way for the simple case.
 *
 * Put it inside `ox-map` (it finds the map) or in any positioned element that covers a map and give
 * it `map`. That element's size is the frame the card keeps inside. The card is passive, the
 * map under it keeps working, unless `interactive`.
 *
 * ```html
 * <ox-map>
 *   <ox-map-callout [position]="stop.position" [accent]="stop.color" closable (onClose)="stop = null">
 *     <strong>{{ stop.title }}</strong> {{ stop.text }}
 *   </ox-map-callout>
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-callout',
  imports: [Bind, NgTemplateOutlet, ButtonModule],
  template: `
    <div [class]="cx('body')" [pBind]="ptm('body')"><ng-content /></div>
    @if (closable()) {
      <span [class]="cx('close')" [pBind]="ptm('close')">
        @if (ownClose(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: texts().close, close: closeFn }" />
        } @else {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="texts().close" (onClick)="close()" />
        }
      </span>
    }
  `,
  providers: [MapCalloutStyle, { provide: MAP_CALLOUT_INSTANCE, useExisting: OxMapCallout }, { provide: PARENT_INSTANCE, useExisting: OxMapCallout }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '[attr.data-side]': 'placed()?.side ?? null',
    '[style.transform]': 'transform()',
    '[style.visibility]': "placed() && open() ? null : 'hidden'",
    '[style.display]': "open() ? null : 'none'",
    '[style.--ox-map-callout-tail.px]': 'placed()?.tail ?? 18',
    '[style.--ox-map-callout-accent]': 'accent()',
    '[style.--ox-map-callout-width]': 'width()',
  },
  hostDirectives: [Bind],
})
export class OxMapCallout extends BaseComponent<MapCalloutPassThrough> {
  componentName = 'OxMapCallout';
  $pcOxMapCallout: OxMapCallout | undefined = inject(MAP_CALLOUT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapCalloutStyle);

  /** The map the point is on; inside `ox-map` it is found, so leave it out there. `null` hides the callout. */
  readonly map = input<MapProjection | null>(inject(MAP_CONTROLLER, { optional: true }));
  /** The point the tail points at, `[longitude, latitude]`; `null` hides the callout. */
  readonly position = input<LngLat | null>(null);
  /** Where the card goes; `auto` is above, below when that runs off the top. */
  readonly side = input<CalloutSide | 'auto'>('auto');
  /** Above/below: which way it opens from its point; `auto` towards the map's middle (people side by side: give one `start`, the other `end`). */
  readonly align = input<CalloutAlign | 'auto'>('auto');
  /** Pixels between the point and the card. */
  readonly gap = input(16);
  /** A CSS colour (the subject's own) for the frame and its tail; the theme's border without. */
  readonly accent = input<string | null>(null);
  /** `card`: a popover's shape; `bubble`: a speech bubble, rounder, framed in `accent` or the primary colour. */
  readonly variant = input<'card' | 'bubble'>('card');
  /** The card's width (any CSS length), never wider than the map less 16 px; as wide as its content without, up to 18rem. */
  readonly width = input<string | null>(null);
  /** Takes the pointer (a card with a button); passive by default so the map under it keeps working. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** Adds a close button, and Esc closes it. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Shown; two-way, the close button and Esc set it to `false`. */
  readonly open = model(true);
  /** `oxMapCalloutClose` as an input, for a wrapper that passes its own content on. */
  readonly closeTemplate = input<TemplateRef<MapCalloutCloseContext> | null>(null);

  /** The close button was pressed, or Esc: the page takes the callout away. */
  readonly onClose = output<void>();

  private readonly closeChild = contentChild(OxMapCalloutClose);
  protected readonly ownClose = computed(() => this.closeTemplate() ?? this.closeChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly size = signal<Size>({ width: 0, height: 0 });
  private readonly frame = signal<Size>({ width: 0, height: 0 });
  /** For a close template: the way to close. */
  protected readonly closeFn = (): void => this.close();

  /** Where the card is now, `null` while it has no size, map or position. */
  protected readonly placed = computed<CalloutPlacement | null>(() => {
    const map = this.map();
    const position = this.position();
    const size = this.size();
    const frame = this.frame();
    if (!map || !position || size.width === 0 || frame.width === 0) return null;
    // The camera moving is what moves a callout besides its point.
    map.camera();
    const anchor = map.project(position);
    if (!anchor) return null;
    return placeCallout({ anchor, size, frame, side: this.side(), align: this.align(), gap: this.gap() });
  });
  protected readonly transform = computed(() => {
    const placed = this.placed();
    return placed ? `translate(${placed.x}px, ${placed.y}px)` : null;
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.element.nativeElement;
      const frame = element.offsetParent instanceof HTMLElement ? element.offsetParent : element.parentElement;
      const read = (): void => {
        this.size.set({ width: element.offsetWidth, height: element.offsetHeight });
        if (frame) this.frame.set({ width: frame.clientWidth, height: frame.clientHeight });
      };
      read();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(read);
      observer.observe(element);
      if (frame) observer.observe(frame);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    // Esc, while it is open and can be closed. A key already handled (a menu inside the card) is left alone.
    effect((onCleanup) => {
      if (!this.closable() || !this.open()) return;
      const press = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        this.close();
      };
      document.addEventListener('keydown', press);
      onCleanup(() => document.removeEventListener('keydown', press));
    });
  }

  /** Closes it: `open` goes `false` and `onClose` says so. */
  close(): void {
    this.open.set(false);
    this.onClose.emit();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof MAP_CALLOUT_TRANSLATION_KEYS, string>> {
    return readMapTexts(this.config.translation, MAP_CALLOUT_TRANSLATION_KEYS, { close: 'Close' }, ['close']);
  }
}
