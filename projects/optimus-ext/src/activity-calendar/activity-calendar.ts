import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ChevronLeftIcon } from '@openng/optimus-ui/icons/chevronleft';
import { ChevronRightIcon } from '@openng/optimus-ui/icons/chevronright';
import { map } from 'rxjs';
import { monthGrid, monthOf, shiftMonth } from './activity-calendar-model';
import { ActivityCalendarStyle } from './activity-calendar-style';

/** What a day is: `marked` (has activity), `special` (a ringed day the rules allow), `future`, or plain `none`. */
export type ActivityCalendarDayState = 'marked' | 'special' | 'future' | 'none';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ActivityCalendarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  title?: Record<string, unknown>;
  button?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  weekdays?: Record<string, unknown>;
  weekday?: Record<string, unknown>;
  days?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  date?: Record<string, unknown>;
}

/**
 * The spoken texts, keys of Optimus's `translation.aria`: the two button names (`previous`, `next`)
 * and what a day says (`{date}` and `{value}` filled in): `marked`, `markedValue`, `special`, `none`, `future`.
 */
export const ACTIVITY_CALENDAR_TRANSLATION_KEYS = {
  previous: 'oxActivityCalendarPrevious',
  next: 'oxActivityCalendarNext',
  marked: 'oxActivityCalendarMarked',
  markedValue: 'oxActivityCalendarMarkedValue',
  special: 'oxActivityCalendarSpecial',
  none: 'oxActivityCalendarNone',
  future: 'oxActivityCalendarFuture',
} as const;

/** Text templates a caller may replace, with `{date}` and `{value}` in them. */
export type ActivityCalendarLabels = Partial<Record<'marked' | 'markedValue' | 'special' | 'none' | 'future', string>>;

const DEFAULT_TEXTS = {
  previous: 'Previous month',
  next: 'Next month',
  marked: '{date}: marked',
  markedValue: '{date}: marked, {value}',
  special: '{date}: special day',
  none: '{date}',
  future: '{date}',
};

type ActivityCalendarTexts = typeof DEFAULT_TEXTS;

const ACTIVITY_CALENDAR_INSTANCE = new InjectionToken<OxActivityCalendar>('ACTIVITY_CALENDAR_INSTANCE');

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

function format(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
}

/**
 * An activity calendar: one month of days, the marked ones filled in the accent and joined into
 * runs within each week, special days ringed, today outlined and the days still to come muted.
 * Previous and next month in the header (never past today's month, nor before `min`). Each day
 * says what it is to a screen reader, with the caller's own `values` ("30 XP") when given. Dumb:
 * `days`, `special` and `today` in, `[(month)]` out. It serves a streak, a habit tracker, the days
 * a team deployed, a booking calendar's busy days.
 *
 * ```html
 * <ox-activity-calendar [days]="active" [special]="rest" today="2026-10-23" [(month)]="month" locale="en" />
 * ```
 */
@Component({
  selector: 'ox-activity-calendar',
  imports: [Bind, ButtonModule, ChevronLeftIcon, ChevronRightIcon],
  template: `
    <div [class]="cx('header')" [pBind]="ptm('header')">
      <h3 [class]="cx('title')" [pBind]="ptm('title')" [id]="uid">{{ title() }}</h3>
      <p-button
        type="button"
        severity="secondary"
        [text]="true"
        [rounded]="true"
        [styleClass]="cx('button')"
        [disabled]="!canGoBack()"
        [ariaLabel]="previousLabel() ?? texts().previous"
        [pt]="buttonPt()"
        (onClick)="go(-1)"
      >
        <svg data-p-icon="chevron-left" aria-hidden="true"></svg>
      </p-button>
      <p-button
        type="button"
        severity="secondary"
        [text]="true"
        [rounded]="true"
        [styleClass]="cx('button')"
        [disabled]="!canGoOn()"
        [ariaLabel]="nextLabel() ?? texts().next"
        [pt]="buttonPt()"
        (onClick)="go(1)"
      >
        <svg data-p-icon="chevron-right" aria-hidden="true"></svg>
      </p-button>
    </div>
    <div [class]="cx('grid')" [pBind]="ptm('grid')" role="group" [attr.aria-labelledby]="uid" [attr.aria-label]="label()">
      <div [class]="cx('weekdays')" [pBind]="ptm('weekdays')" aria-hidden="true">
        @for (name of weekdays(); track $index) {
          <span [class]="cx('weekday')" [pBind]="ptm('weekday')">{{ name }}</span>
        }
      </div>
      <ol [class]="cx('days')" [pBind]="ptm('days')">
        @for (week of weeks(); track $index) {
          @for (cell of week; track cell.key) {
            <li [class]="cx('cell', { state: cell.state, today: cell.today, joinPrevious: cell.joinPrevious, joinNext: cell.joinNext })" [pBind]="ptm('cell')">
              @if (cell.day) {
                <span [class]="cx('date')" [pBind]="ptm('date')" aria-hidden="true">{{ cell.date }}</span>
                <span [class]="cx('spoken')">{{ cell.text }}</span>
              }
            </li>
          }
        }
      </ol>
    </div>
  `,
  providers: [
    ActivityCalendarStyle,
    { provide: ACTIVITY_CALENDAR_INSTANCE, useExisting: OxActivityCalendar },
    { provide: PARENT_INSTANCE, useExisting: OxActivityCalendar },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxActivityCalendar extends BaseComponent<ActivityCalendarPassThrough> {
  componentName = 'OxActivityCalendar';
  $pcOxActivityCalendar: OxActivityCalendar | undefined = inject(ACTIVITY_CALENDAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ActivityCalendarStyle);

  /** Marked days, `yyyy-mm-dd`. */
  readonly days = input<Iterable<string>>([]);
  /** Special days, ringed; they join a run without being marked. */
  readonly special = input<Iterable<string>>([]);
  /** Today, `yyyy-mm-dd`: outlined, and the days after it are muted. Defaults to the browser's today. */
  readonly today = input<string>(new Date().toLocaleDateString('sv'));
  /** The month shown, `yyyy-mm`; `null` shows today's month. */
  readonly month = model<string | null>(null);
  /** The earliest month to go back to, `yyyy-mm`. */
  readonly min = input<string | null>(null);
  /** The language of month and day names; the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** 1: weeks start on Monday (ISO), 0: on Sunday. */
  readonly weekStart = input<0 | 1>(1);
  /** What each marked day was, already formatted ("30 XP"), for its spoken text. */
  readonly values = input<Readonly<Record<string, string>>>({});
  /** The calendar's accessible name besides the month title. */
  readonly label = input<string | null>(null);
  /** The previous-month button's name, already translated; `null` takes Optimus's `translation.aria`. */
  readonly previousLabel = input<string | null>(null);
  /** The next-month button's name, already translated; `null` takes Optimus's `translation.aria`. */
  readonly nextLabel = input<string | null>(null);
  /** What a day says, with `{date}` and `{value}`; the domain's words ("streak freeze"). */
  readonly labels = input<ActivityCalendarLabels>({});

  protected readonly uid = `ox-activity-calendar-${++nextId}`;

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly buttonPt = computed(() => ({ root: this.ptm('button') }));
  protected readonly shown = computed(() => this.month() ?? monthOf(this.today()));
  private readonly markedSet = computed(() => new Set(this.days()));
  private readonly specialSet = computed(() => new Set(this.special()));

  protected readonly title = computed(() => {
    const [year, m] = this.shown().split('-').map(Number);
    return format(this.locale(), { month: 'long', year: 'numeric' }).format(new Date(Date.UTC(year, m - 1, 1)));
  });

  protected readonly weekdays = computed(() => {
    const names = format(this.locale(), { weekday: 'narrow' });
    // 2024-01-07 is a Sunday.
    return Array.from({ length: 7 }, (_, i) => names.format(new Date(Date.UTC(2024, 0, 7 + ((i + this.weekStart()) % 7)))));
  });

  protected readonly weeks = computed(() => {
    const marked = this.markedSet();
    const special = this.specialSet();
    const today = this.today();
    const values = this.values();
    const texts = { ...this.texts(), ...this.labels() };
    const long = format(this.locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    const inRun = (day: string | null): boolean => !!day && (marked.has(day) || special.has(day));
    return monthGrid(this.shown(), this.weekStart()).map((week) =>
      week.map((cell, i) => {
        if (!cell.day) {
          return { key: `blank-${cell.column}-${i}`, day: null, date: 0, state: 'blank', today: false, joinPrevious: false, joinNext: false, text: '' };
        }
        const day = cell.day;
        const run = inRun(day);
        const state: ActivityCalendarDayState = marked.has(day) ? 'marked' : special.has(day) ? 'special' : day > today ? 'future' : 'none';
        const [y, m, d] = day.split('-').map(Number);
        const date = long.format(new Date(Date.UTC(y, m - 1, d)));
        const value = state === 'marked' ? (values[day] ?? '') : '';
        const template = state === 'marked' ? (value ? texts.markedValue : texts.marked) : texts[state];
        return {
          key: day,
          day,
          date: cell.date,
          state,
          today: day === today,
          joinPrevious: run && inRun(week[i - 1]?.day ?? null),
          joinNext: run && inRun(week[i + 1]?.day ?? null),
          text: fill(template, { date, value }),
        };
      }),
    );
  });

  protected readonly canGoBack = computed(() => {
    const min = this.min();
    return !min || this.shown() > min;
  });
  protected readonly canGoOn = computed(() => this.shown() < monthOf(this.today()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected go(step: 1 | -1): void {
    const next = shiftMonth(this.shown(), step);
    this.month.set(next === monthOf(this.today()) ? null : next);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): ActivityCalendarTexts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const keys = ACTIVITY_CALENDAR_TRANSLATION_KEYS;
    return {
      previous: aria[keys.previous] ?? DEFAULT_TEXTS.previous,
      next: aria[keys.next] ?? DEFAULT_TEXTS.next,
      marked: aria[keys.marked] ?? DEFAULT_TEXTS.marked,
      markedValue: aria[keys.markedValue] ?? DEFAULT_TEXTS.markedValue,
      special: aria[keys.special] ?? DEFAULT_TEXTS.special,
      none: aria[keys.none] ?? DEFAULT_TEXTS.none,
      future: aria[keys.future] ?? DEFAULT_TEXTS.future,
    };
  }
}
