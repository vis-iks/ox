import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, model, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { scrubberFraction, scrubberKey, scrubberValue } from './media-scrubber-model';
import { MediaScrubberStyle } from './media-scrubber-style';

/** A stretch drawn on the bar: a recorded event, a chapter, a loaded part. */
export interface ScrubberSpan {
  readonly id: string;
  /** Where it starts, in the bar's units. */
  readonly from: number;
  /** Where it ends. */
  readonly to: number;
  /** Its colour, any CSS colour; the `span.color` token when absent. */
  readonly color?: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MediaScrubberPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  surface?: Record<string, unknown>;
  track?: Record<string, unknown>;
  played?: Record<string, unknown>;
  span?: Record<string, unknown>;
  future?: Record<string, unknown>;
  thumb?: Record<string, unknown>;
}

/** The text it speaks, a key of Optimus's `translation.aria` (set it with `Optimus.setTranslation`). */
export const MEDIA_SCRUBBER_TRANSLATION_KEYS = { label: 'oxMediaScrubberLabel' } as const;

const DEFAULT_LABEL = 'Position';

const MEDIA_SCRUBBER_INSTANCE = new InjectionToken<OxMediaScrubber>('MEDIA_SCRUBBER_INSTANCE');

/**
 * The seek bar of a player: a slider over a span of numbers (seconds, milliseconds), with the
 * played part filled, optional stretches drawn on it (events, chapters) and a part that cannot be
 * reached yet (the future of a live recording) hatched. Click, drag or the arrow keys move it;
 * the component only emits `onSeek`, the owner of the position decides what to do with it.
 *
 * ```html
 * <ox-media-scrubber [value]="time()" [max]="duration()" (onSeek)="time.set($event)" />
 * ```
 */
@Component({
  selector: 'ox-media-scrubber',
  imports: [Bind],
  template: `
    <div
      #surface
      [class]="cx('surface')"
      [pBind]="ptm('surface')"
      role="slider"
      tabindex="0"
      [attr.aria-label]="ariaLabel() ?? label()"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="value()"
      [attr.aria-valuetext]="valueText()"
      [attr.aria-disabled]="disabled()"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerUp($event)"
      (keydown)="onKey($event)"
    >
      <span [class]="cx('track')" [pBind]="ptm('track')">
        <span [class]="cx('played')" [pBind]="ptm('played')" [style.width.%]="fraction() * 100"></span>
        @for (box of spanBoxes(); track box.span.id) {
          <span [class]="cx('span')" [pBind]="ptm('span')" [style.left.%]="box.left" [style.width.%]="box.width" [style.background]="box.span.color ?? null"></span>
        }
        @if (futureLeft() < 100) {
          <span [class]="cx('future')" [pBind]="ptm('future')" [style.left.%]="futureLeft()"></span>
        }
      </span>
      <span [class]="cx('thumb')" [pBind]="ptm('thumb')" [style.left.%]="fraction() * 100"></span>
    </div>
  `,
  providers: [MediaScrubberStyle, { provide: MEDIA_SCRUBBER_INSTANCE, useExisting: OxMediaScrubber }, { provide: PARENT_INSTANCE, useExisting: OxMediaScrubber }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMediaScrubber extends BaseComponent<MediaScrubberPassThrough> {
  componentName = 'OxMediaScrubber';
  $pcOxMediaScrubber: OxMediaScrubber | undefined = inject(MEDIA_SCRUBBER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MediaScrubberStyle);

  /** The position, in the bar's units. */
  readonly value = input(0);
  /** The start of the bar. */
  readonly min = input(0);
  /** The end of the bar. */
  readonly max = input.required<number>();
  /** How far an arrow key moves, in the bar's units. */
  readonly step = input(1);
  /** How far an arrow key with Shift moves; `step` when absent. */
  readonly largeStep = input<number | null>(null);
  /** How far Page Up and Page Down move; ten steps when absent. */
  readonly pageStep = input<number | null>(null);
  /** A pointer lands on a multiple of this (1000 for whole seconds of milliseconds); 0 lands anywhere. */
  readonly round = input(0);
  /** The furthest the position may go: the live edge of a recording. The end of the bar when absent. */
  readonly limit = input<number | null>(null);
  /** The thick bar with a marker line (`bar`), or a thin one with a round knob (`line`). */
  readonly variant = input<'bar' | 'line'>('bar');
  /** Stretches drawn on the bar, such as events. */
  readonly spans = input<readonly ScrubberSpan[]>([]);
  /** Where the part that is not there yet starts, hatched to the end; none when absent. */
  readonly unavailableFrom = input<number | null>(null);
  /** Stops click, drag and keys from seeking; the bar is only shown. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The accessible name; by default the `oxMediaScrubberLabel` text. */
  readonly ariaLabel = input<string | null>(null);
  /** How the position is spoken ("1:05 of 3:00"); the number when absent. */
  readonly valueText = input<string | null>(null);
  /** Whether a drag is under way (two-way), for an owner that must not move the position meanwhile. */
  readonly scrubbing = model(false);
  /** The position the user asks for, by click, drag or key. */
  readonly onSeek = output<number>();

  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  protected readonly label = toSignal(this.config.translationObserver.pipe(map(() => this.readLabel())), { initialValue: this.readLabel() });

  protected readonly fraction = computed(() => scrubberFraction(this.value(), this.min(), this.max()));
  protected readonly futureLeft = computed(() => {
    const from = this.unavailableFrom();
    return from === null ? 100 : scrubberFraction(from, this.min(), this.max()) * 100;
  });
  protected readonly spanBoxes = computed(() =>
    this.spans().map((span) => {
      const left = scrubberFraction(span.from, this.min(), this.max()) * 100;
      return { span, left, width: scrubberFraction(span.to, this.min(), this.max()) * 100 - left };
    }),
  );
  private readonly top = computed(() => Math.min(this.max(), this.limit() ?? this.max()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.disabled() || event.button !== 0) return;
    // A viewer around the player must not take a drag on the bar for a swipe.
    event.stopPropagation();
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // not an active pointer (a synthetic event): dragging still works while it stays over the bar
    }
    this.scrubbing.set(true);
    this.seekTo(event.clientX);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.scrubbing()) this.seekTo(event.clientX);
  }

  protected onPointerUp(event: PointerEvent): void {
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      // see onPointerDown
    }
    this.scrubbing.set(false);
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.disabled() || event.ctrlKey || event.metaKey || event.altKey) return;
    const next = scrubberKey(event.key, this.value(), { min: this.min(), max: this.top(), step: this.step(), largeStep: this.largeStep() ?? undefined, pageStep: this.pageStep() ?? undefined }, event.shiftKey);
    if (next === null) return;
    // Its keys are its own: a viewer's arrows (previous, next) wait until focus leaves the bar.
    event.preventDefault();
    event.stopPropagation();
    this.onSeek.emit(next);
  }

  private seekTo(clientX: number): void {
    const rect = this.surface().nativeElement.getBoundingClientRect();
    if (rect.width === 0) return;
    const value = scrubberValue((clientX - rect.left) / rect.width, this.min(), this.max(), this.round());
    this.onSeek.emit(Math.min(value, this.top()));
  }

  private readLabel(): string {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return aria[MEDIA_SCRUBBER_TRANSLATION_KEYS.label] ?? DEFAULT_LABEL;
  }
}
