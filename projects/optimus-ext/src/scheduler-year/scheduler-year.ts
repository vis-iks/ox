import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, afterNextRender, computed, inject, input, linkedSignal, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type LocalDate, type SchedulerDayClick, type SchedulerEvent, dayList, fillText, longDay, monthName, readSchedulerTexts, todayLocal, viewRange, weekdayNarrow } from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import { yearKeyTarget, yearMonths } from './scheduler-year-model';
import { SchedulerYearStyle } from './scheduler-year-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SchedulerYearPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  month?: Record<string, unknown>;
  name?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  weekday?: Record<string, unknown>;
  day?: Record<string, unknown>;
}

/**
 * The words a day is read out with, after its date: `none`, `one` and `many` (`{count}`) events.
 * Spoken, so they are under `translation.aria`.
 */
export const SCHEDULER_YEAR_TRANSLATION_KEYS = {
  none: 'oxSchedulerYearNone',
  one: 'oxSchedulerYearOne',
  many: 'oxSchedulerYearMany',
} as const;

const DEFAULT_TEXTS = {
  none: 'no events',
  one: '1 event',
  many: '{count} events',
};

const SCHEDULER_YEAR_INSTANCE = new InjectionToken<OxSchedulerYear>('SCHEDULER_YEAR_INSTANCE');

/**
 * The year view: twelve small months side by side, each day tinted by how busy it is (none, one,
 * two, three, four or more events), the shape of a year at a glance. A day is a link when `dayHref`
 * gives it an address, and so is a month's name with `monthHref`; the arrow keys walk the days (one
 * tab stop for the whole year) and Home and End go to the week's ends.
 *
 * ```html
 * <ox-scheduler-year [date]="'2026-10-12'" [events]="events" [dayHref]="dayHref" />
 * ```
 */
@Component({
  selector: 'ox-scheduler-year',
  imports: [Bind],
  template: `
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @for (month of months(); track month.key) {
        <section [class]="cx('month')" [pBind]="ptm('month')" [attr.data-month]="month.key" [attr.aria-label]="month.name">
          @if (monthHref()(month.month); as href) {
            <a [class]="cx('name')" [pBind]="ptm('name')" [attr.href]="href" (click)="monthClick($event, month.month, href)">{{ month.name }}</a>
          } @else {
            <span [class]="cx('name')" [pBind]="ptm('name')">{{ month.name }}</span>
          }
          <div [class]="cx('grid')" [pBind]="ptm('grid')">
            @for (weekday of weekdays(); track $index) {
              <span [class]="cx('weekday')" [pBind]="ptm('weekday')" aria-hidden="true">{{ weekday }}</span>
            }
            @for (day of month.days; track day.day) {
              @if (day.outside) {
                <span [class]="cx('day', { day })" [pBind]="ptm('day')" aria-hidden="true"></span>
              } @else if (dayHref()(day.day); as href) {
                <a
                  [class]="cx('day', { day })"
                  [pBind]="ptm('day')"
                  [attr.data-day]="day.day"
                  [attr.href]="href"
                  [attr.aria-label]="day.label"
                  [attr.aria-current]="day.today ? 'date' : null"
                  [attr.title]="day.label"
                  [tabindex]="day.day === focusDay() ? 0 : -1"
                  (click)="dayClick($event, day.day, href)"
                  >{{ day.number }}</a
                >
              } @else {
                <span [class]="cx('day', { day })" [pBind]="ptm('day')" [attr.aria-current]="day.today ? 'date' : null" [attr.title]="day.label">{{ day.number }}</span>
              }
            }
          </div>
        </section>
      }
    </div>
  `,
  providers: [SchedulerYearStyle, { provide: SCHEDULER_YEAR_INSTANCE, useExisting: OxSchedulerYear }, { provide: PARENT_INSTANCE, useExisting: OxSchedulerYear }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxSchedulerYear extends BaseComponent<SchedulerYearPassThrough> {
  componentName = 'OxSchedulerYear';
  $pcOxSchedulerYear: OxSchedulerYear | undefined = inject(SCHEDULER_YEAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SchedulerYearStyle);

  /** Any day of the year shown; it is also the day the keyboard starts on. */
  readonly date = input<LocalDate>(todayLocal());
  /** The events; a day is tinted by how many touch it. */
  readonly events = input<readonly SchedulerEvent[]>([]);
  /** Today, ringed; the viewer's today by default. */
  readonly today = input<LocalDate>(todayLocal());
  /** The locale the month and weekday names are said in. */
  readonly locale = input('en');
  /** A day's address; with none the days are plain text. */
  readonly dayHref = input<(day: LocalDate) => string | null>(() => null);
  /** A month name's address, given the month's first day; with none the names are plain headings. */
  readonly monthHref = input<(month: LocalDate) => string | null>(() => null);

  /** A click on a day; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onDayClick = output<SchedulerDayClick>();
  /** A click on a month's name, with the month's first day as `date`; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onMonthClick = output<SchedulerDayClick>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** The day that takes the year's one tab stop: the date, until the arrow keys move it. */
  protected readonly focusDay = linkedSignal(() => this.date());

  protected readonly weekdays = computed(() => dayList(viewRange('week', this.date())).map((day) => weekdayNarrow(day, this.locale())));

  protected readonly months = computed(() => {
    const locale = this.locale();
    const texts = this.texts();
    return yearMonths(this.date(), this.events(), this.today()).map((month) => ({
      ...month,
      name: monthName(month.month, locale),
      days: month.days.map((day) => ({ ...day, label: `${longDay(day.day, locale)}, ${fillText(day.count === 0 ? texts.none : day.count === 1 ? texts.one : texts.many, { count: day.count })}` })),
    }));
  });

  constructor() {
    super();
    // On a narrow screen the months stack: open on the date's month rather than on January.
    afterNextRender(() => {
      const host = this.host.nativeElement;
      const month = host.querySelector<HTMLElement>(`[data-month="${this.date().slice(0, 7)}"]`);
      if (month && month.offsetTop + month.offsetHeight > host.clientHeight) host.scrollTop = month.offsetTop - 8;
    });
  }

  /** Arrows move a day or a week, Home and End to the week's ends; the year's edges stop them. */
  protected onKey(event: KeyboardEvent): void {
    const from = this.focusDay();
    const next = yearKeyTarget(from, event.key);
    if (!next) return;
    // The page's own arrow keys (previous/next year) wait until focus leaves the days.
    event.preventDefault();
    event.stopPropagation();
    if (next.slice(0, 4) !== from.slice(0, 4)) return;
    this.focusDay.set(next);
    queueMicrotask(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
  }

  protected dayClick(event: MouseEvent, date: LocalDate, href: string): void {
    this.onDayClick.emit({ date, href, originalEvent: event });
  }

  protected monthClick(event: MouseEvent, date: LocalDate, href: string): void {
    this.onMonthClick.emit({ date, href, originalEvent: event });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, SCHEDULER_YEAR_TRANSLATION_KEYS, DEFAULT_TEXTS, ['none', 'one', 'many']);
  }
}
