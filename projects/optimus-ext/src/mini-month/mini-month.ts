import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, afterNextRender, computed, inject, input, linkedSignal, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { addMonths, longDay, monthTitle, readSchedulerTexts, startOfMonth, todayLocal, weekdayNarrow, type DateRange, type LocalDate, type SchedulerDayClick } from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import { miniMonthDays, miniMonthKeyTarget } from './mini-month-model';
import { MiniMonthStyle } from './mini-month-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MiniMonthPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  title?: Record<string, unknown>;
  nav?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  weekday?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  day?: Record<string, unknown>;
  dot?: Record<string, unknown>;
}

/** The texts it speaks, keys of Optimus's `translation.aria`. */
export const MINI_MONTH_TRANSLATION_KEYS = {
  previous: 'oxMiniMonthPrevious',
  next: 'oxMiniMonthNext',
  marked: 'oxMiniMonthMarked',
} as const;

const DEFAULT_TEXTS = {
  previous: 'Previous month',
  next: 'Next month',
  marked: 'has events',
};

const MINI_MONTH_INSTANCE = new InjectionToken<OxMiniMonth>('MINI_MONTH_INSTANCE');

/**
 * The small month beside a calendar: browse months without moving the calendar, see which days it
 * shows (a soft band) and which have something on them (a dot), and jump to a day. With `dayHref`
 * every day is a real link, else a button; both report `onDayClick`.
 *
 * ```html
 * <ox-mini-month [date]="date()" [range]="range()" [marked]="busyDays()" (onDayClick)="date.set($event.date)" />
 * ```
 */
@Component({
  selector: 'ox-mini-month',
  imports: [Bind],
  template: `
    <div [class]="cx('header')" [pBind]="ptm('header')">
      <span [class]="cx('title')" [pBind]="ptm('title')" aria-live="polite">{{ title() }}</span>
      <button type="button" [class]="cx('nav')" [pBind]="ptm('nav')" [attr.aria-label]="texts().previous" (click)="browse(-1)"><i class="pi pi-chevron-left" aria-hidden="true"></i></button>
      <button type="button" [class]="cx('nav')" [pBind]="ptm('nav')" [attr.aria-label]="texts().next" (click)="browse(1)"><i class="pi pi-chevron-right" aria-hidden="true"></i></button>
    </div>
    <div [class]="cx('grid')" [pBind]="ptm('grid')" (keydown)="onKey($event)" role="presentation">
      @for (weekday of weekdays(); track $index) {
        <span [class]="cx('weekday')" [pBind]="ptm('weekday')" aria-hidden="true">{{ weekday }}</span>
      }
      @for (day of days(); track day.day) {
        <span [class]="cx('cell', { day })" [pBind]="ptm('cell')">
          @if (day.href; as href) {
            <a
              [class]="cx('day', { day })"
              [pBind]="ptm('day')"
              [attr.href]="href"
              [attr.data-day]="day.day"
              [attr.tabindex]="day.day === focusDay() ? 0 : -1"
              [attr.aria-label]="day.label"
              [attr.aria-current]="day.selected ? 'date' : null"
              [attr.aria-disabled]="day.disabled ? 'true' : null"
              (click)="dayClick($event, day.day, href, day.disabled)"
            >{{ day.number }}@if (day.marked) {<span [class]="cx('dot')" [pBind]="ptm('dot')"></span>}</a>
          } @else {
            <button
              type="button"
              [class]="cx('day', { day })"
              [pBind]="ptm('day')"
              [attr.data-day]="day.day"
              [attr.tabindex]="day.day === focusDay() ? 0 : -1"
              [attr.aria-label]="day.label"
              [attr.aria-current]="day.selected ? 'date' : null"
              [attr.aria-disabled]="day.disabled ? 'true' : null"
              (click)="dayClick($event, day.day, null, day.disabled)"
            >{{ day.number }}@if (day.marked) {<span [class]="cx('dot')" [pBind]="ptm('dot')"></span>}</button>
          }
        </span>
      }
    </div>
  `,
  providers: [MiniMonthStyle, { provide: MINI_MONTH_INSTANCE, useExisting: OxMiniMonth }, { provide: PARENT_INSTANCE, useExisting: OxMiniMonth }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMiniMonth extends BaseComponent<MiniMonthPassThrough> {
  componentName = 'OxMiniMonth';
  $pcOxMiniMonth: OxMiniMonth | undefined = inject(MINI_MONTH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MiniMonthStyle);

  /** The selected day, or `null` for none (the month then follows `today`). The month follows it until the viewer browses. */
  readonly date = input<LocalDate | null>(todayLocal());
  /** The days the calendar shows; a range of two to seven days gets a band. */
  readonly range = input<DateRange | null>(null);
  /** Today, ringed; the viewer's today by default. */
  readonly today = input<LocalDate>(todayLocal());
  /** The days with something on them, dotted. */
  readonly marked = input<ReadonlySet<LocalDate>>(new Set());
  /** The locale the month and the days are said in. */
  readonly locale = input('en');
  /** A day's address; with none the days are buttons. Called inside the view, so it may read signals (a router's URL). */
  readonly dayHref = input<(day: LocalDate) => string | null>(() => null);
  /** Days that cannot be picked: they are dimmed, say so to a screen reader and report no click. Called inside the view, so it may read signals. */
  readonly disabledDay = input<(day: LocalDate) => boolean>(() => false);

  /** A click on a day; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onDayClick = output<SchedulerDayClick>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** The first day of the month on show. */
  protected readonly month = linkedSignal(() => startOfMonth(this.date() ?? this.today()));
  /** The day that takes the month's one tab stop: the date when it is in sight, else the month's first. */
  protected readonly focusDay = linkedSignal(() => {
    const date = this.date() ?? this.today();
    return date.slice(0, 7) === this.month().slice(0, 7) ? date : this.month();
  });

  protected readonly title = computed(() => monthTitle(this.month(), this.locale()));
  protected readonly days = computed(() => {
    const href = this.dayHref();
    const texts = this.texts();
    return miniMonthDays(this.month(), { date: this.date(), today: this.today(), range: this.range(), marked: this.marked(), disabled: this.disabledDay() }).map((day) => {
      const name = longDay(day.day, this.locale());
      return { ...day, href: href(day.day), label: day.marked ? `${name}, ${texts.marked}` : name };
    });
  });
  protected readonly weekdays = computed(() => this.days().slice(0, 7).map((day) => weekdayNarrow(day.day, this.locale())));

  /** Shows the month before (`-1`) or after (`1`), without moving the date. */
  browse(direction: 1 | -1): void {
    this.month.update((month) => addMonths(month, direction));
  }

  protected dayClick(event: MouseEvent, date: LocalDate, href: string | null, disabled: boolean): void {
    if (disabled) {
      event.preventDefault();
      return;
    }
    this.onDayClick.emit({ date, href, originalEvent: event });
  }

  /** Arrows move a day or a week, Home and End to the week's ends, Page Up and Down a month; the month follows. */
  protected onKey(event: KeyboardEvent): void {
    const from = this.focusDay();
    const next = event.key === 'PageUp' ? addMonths(from, -1) : event.key === 'PageDown' ? addMonths(from, 1) : miniMonthKeyTarget(from, event.key);
    if (!next || event.altKey || event.ctrlKey || event.metaKey) return;
    // The page's own arrow keys (previous and next week) wait until focus leaves the days.
    event.preventDefault();
    event.stopPropagation();
    this.month.set(startOfMonth(next));
    this.focusDay.set(next);
    // Once drawn: the day may be in a month that was not on show.
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus(), { injector: this.injector });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, MINI_MONTH_TRANSLATION_KEYS, DEFAULT_TEXTS, ['previous', 'next', 'marked']);
  }
}
