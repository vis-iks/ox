import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { DateScrubberStyle } from './date-scrubber-style';

/** A stretch of a long list that starts at `top` px: a month of a photo timeline. */
export interface DateScrubberMark {
  /** `2026-10`: the year is its first four characters. */
  readonly key: string;
  /** A time in it (epoch ms), for its label. */
  readonly at: number;
  readonly top: number;
}

/** Attributes for each element, through `pt` (`{ rail: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface DateScrubberPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  rail?: Record<string, unknown>;
  dot?: Record<string, unknown>;
  year?: Record<string, unknown>;
  now?: Record<string, unknown>;
  bubble?: Record<string, unknown>;
}

/** The text it speaks, as a key of Optimus's `translation.aria` (set it with `Optimus.setTranslation`). */
export const DATE_SCRUBBER_TRANSLATION_KEYS = { label: 'oxDateScrubberLabel' } as const;

const DEFAULT_TEXTS = { label: 'Jump to a date' };

/** Year labels closer than this (px) to the previous one are left out. */
const LABEL_GAP = 18;

const DATE_SCRUBBER_INSTANCE = new InjectionToken<OxDateScrubber>('DATE_SCRUBBER_INSTANCE');

/**
 * A date rail over a scroll position, as along Google Photos' and Immich's timelines: the years
 * down the rail at the height where they start, a dot per month, a line where the view is. Hover
 * shows the month under the pointer; click or drag jumps there (`seek`, in px of the content). As
 * a slider, Arrow keys move a month, Page Up / Down a year, Home / End go to the ends. It follows
 * the list it steers: `marks`, `scrollTop`, `viewportHeight` and `contentHeight` come from it.
 * Month names come from `Intl` in `locale`.
 *
 * ```html
 * <ox-date-scrubber [marks]="months" [scrollTop]="top" [viewportHeight]="h" [contentHeight]="total" (seek)="scrollTo($event)" />
 * ```
 *
 * Give it a height (it fills its parent's); its width is the `root.width` token (3.25rem).
 */
@Component({
  selector: 'ox-date-scrubber',
  imports: [Bind],
  template: `
    <div
      [class]="cx('rail')"
      [pBind]="ptm('rail')"
      role="slider"
      tabindex="0"
      [attr.aria-label]="texts().label"
      aria-valuemin="0"
      [attr.aria-valuemax]="marks().length ? marks().length - 1 : 0"
      [attr.aria-valuenow]="currentIndex()"
      [attr.aria-valuetext]="currentLabel()"
      (pointerdown)="onDown($event)"
      (pointermove)="onMove($event)"
      (pointerup)="onUp()"
      (pointercancel)="onUp()"
      (pointerleave)="hover.set(null)"
      (keydown)="onKey($event)"
    >
      @for (mark of dots(); track mark.key) {
        <span [class]="cx('dot')" [pBind]="ptm('dot')" [style.top.%]="mark.fraction * 100"></span>
      }
      @for (year of years(); track year.label) {
        <span [class]="cx('year')" [pBind]="ptm('year')" [style.top.%]="year.fraction * 100">{{ year.label }}</span>
      }
      <span [class]="cx('now')" [pBind]="ptm('now')" [style.top.%]="viewFraction() * 100"></span>
      @if (hover(); as at) {
        <span [class]="cx('bubble')" [pBind]="ptm('bubble')" [style.top.px]="at.y">{{ at.label }}</span>
      }
    </div>
  `,
  providers: [DateScrubberStyle, { provide: DATE_SCRUBBER_INSTANCE, useExisting: OxDateScrubber }, { provide: PARENT_INSTANCE, useExisting: OxDateScrubber }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDateScrubber extends BaseComponent<DateScrubberPassThrough> {
  componentName = 'OxDateScrubber';
  $pcOxDateScrubber: OxDateScrubber | undefined = inject(DATE_SCRUBBER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DateScrubberStyle);

  /** The months, top down: where each starts in the content. */
  readonly marks = input.required<readonly DateScrubberMark[]>();
  /** The list's scroll position, in px. */
  readonly scrollTop = input(0);
  /** The height of the visible part of the list, in px; with `contentHeight` it places the "now" line. */
  readonly viewportHeight = input(0);
  /** The height of the whole list, in px; the rail maps `0` to `contentHeight - viewportHeight` onto its length. */
  readonly contentHeight = input(0);
  /** The language of the month names (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** Where to scroll the list, in px of its content. */
  readonly seek = output<number>();

  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly hover = signal<{ readonly y: number; readonly label: string } | null>(null);
  private readonly dragging = signal(false);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  private readonly scrollable = computed(() => Math.max(1, this.contentHeight() - this.viewportHeight()));
  private readonly monthFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { month: 'short', year: 'numeric' }));

  protected readonly dots = computed(() => this.marks().map((mark) => ({ key: mark.key, fraction: Math.min(1, mark.top / this.scrollable()) })));
  /** The first month of each year met going down, with labels that would collide left out. */
  protected readonly years = computed(() => {
    const height = this.hostEl.clientHeight || 600;
    const out: { label: string; fraction: number }[] = [];
    let lastY = -Infinity;
    let lastYear = '';
    for (const mark of this.marks()) {
      const year = mark.key.slice(0, 4);
      if (year === lastYear) continue;
      lastYear = year;
      const fraction = Math.min(1, mark.top / this.scrollable());
      if (fraction * height - lastY < LABEL_GAP) continue;
      lastY = fraction * height;
      out.push({ label: year, fraction });
    }
    return out;
  });
  protected readonly viewFraction = computed(() => Math.min(1, this.scrollTop() / this.scrollable()));
  protected readonly currentIndex = computed(() => this.indexAt(this.scrollTop()));
  protected readonly currentLabel = computed(() => {
    const mark = this.marks()[this.currentIndex()];
    return mark ? this.monthFormat().format(mark.at) : '';
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The last month that starts at or above `top`. */
  private indexAt(top: number): number {
    const marks = this.marks();
    let found = 0;
    for (let i = 0; i < marks.length; i++) {
      if (marks[i].top <= top + 1) found = i;
      else break;
    }
    return found;
  }

  private topAt(clientY: number): { top: number; y: number } {
    const rail = this.hostEl.querySelector('[role="slider"]')!.getBoundingClientRect();
    const y = Math.min(rail.height, Math.max(0, clientY - rail.top));
    return { top: (y / Math.max(1, rail.height)) * this.scrollable(), y };
  }

  private showAt(clientY: number): number {
    const { top, y } = this.topAt(clientY);
    const mark = this.marks()[this.indexAt(top)];
    this.hover.set(mark ? { y, label: this.monthFormat().format(mark.at) } : null);
    return top;
  }

  protected onDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.dragging.set(true);
    this.seek.emit(this.showAt(event.clientY));
  }

  protected onMove(event: PointerEvent): void {
    const top = this.showAt(event.clientY);
    if (this.dragging()) this.seek.emit(top);
  }

  protected onUp(): void {
    this.dragging.set(false);
  }

  protected onKey(event: KeyboardEvent): void {
    const marks = this.marks();
    if (!marks.length) return;
    const index = this.currentIndex();
    const yearOf = (i: number): string => marks[i].key.slice(0, 4);
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        next = Math.min(marks.length - 1, index + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        next = Math.max(0, index - 1);
        break;
      case 'PageDown': {
        next = index;
        while (next < marks.length - 1 && yearOf(next) === yearOf(index)) next++;
        break;
      }
      case 'PageUp': {
        next = index;
        // To the start of this year, or of the year before when already there.
        const target = index > 0 && yearOf(index - 1) !== yearOf(index) ? yearOf(index - 1) : yearOf(index);
        while (next > 0 && yearOf(next - 1) === target) next--;
        if (yearOf(next) !== target) next = Math.max(0, next - 1);
        break;
      }
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = marks.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.seek.emit(marks[next].top);
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { label: aria[DATE_SCRUBBER_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label };
  }
}
