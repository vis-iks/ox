import {
  addDays,
  addMonths,
  dateOf,
  isSchedulerView,
  longDay,
  monthTitle,
  overlapsRange,
  rangeTitle,
  shiftDate,
  startOfMonth,
  viewRange,
  type DateRange,
  type LocalDate,
  type SchedulerCalendar,
  type SchedulerEvent,
  type SchedulerResource,
  type SchedulerView,
  type TimelineSpan,
} from 'optimus-ext/scheduler';

/** The views `ox-calendar` draws itself; `year`, `timeline` and views of your own come in through `oxCalendarView`. */
export const CALENDAR_BUILT_IN_VIEWS = ['day', 'workweek', 'week', 'month', 'agenda', 'rooms'] as const satisfies readonly SchedulerView[];

/** A calendar with a name, so it can be listed and turned off. */
export interface NamedCalendar extends SchedulerCalendar {
  readonly name?: string;
}

/** How a view of your own counts: how many days it shows and steps by. A known view (`week`, `timeline`) has its own days. */
export interface CalendarViewDays {
  readonly days?: number;
  readonly span?: TimelineSpan;
}

/** Where the calendar is, as `onNavigate` reports it: enough to load the events of what is on screen. */
export interface CalendarPlace {
  readonly view: string;
  readonly date: LocalDate;
  readonly range: DateRange;
}

/** What a view needs to draw itself: the context of `oxCalendarView`. */
export interface CalendarState extends CalendarPlace {
  /** Every day of `range`. */
  readonly days: readonly LocalDate[];
  /** The events on screen: in `range`, of the calendars that are on. */
  readonly events: readonly SchedulerEvent[];
  readonly calendars: readonly NamedCalendar[];
  readonly resources: readonly SchedulerResource[];
  readonly today: LocalDate;
  /** Minutes since midnight. */
  readonly now: number;
  readonly locale: string;
  readonly hour12: boolean;
  readonly openId: string | null;
  /** The zoom level, for `gridHourRem` and `timelineHourRem`. */
  readonly zoom: number;
}

/** The days `view` shows around `date`. */
export function calendarRange(view: string, date: LocalDate, options: CalendarViewDays = {}): DateRange {
  if (options.days) return { from: date, to: addDays(date, options.days) };
  return viewRange(isSchedulerView(view) ? view : 'day', date, options.span);
}

/** The date one period earlier (`-1`) or later (`1`). */
export function calendarStep(view: string, date: LocalDate, direction: 1 | -1, options: CalendarViewDays = {}): LocalDate {
  if (options.days) return addDays(date, direction * options.days);
  return shiftDate(isSchedulerView(view) ? view : 'day', date, direction, options.span);
}

/** What the bar says: the day, the month, the year, or the first and last day. */
export function calendarTitle(view: string, date: LocalDate, range: DateRange, locale: string): string {
  if (view === 'month') return monthTitle(date, locale);
  if (view === 'year') return date.slice(0, 4);
  const last = addDays(range.to, -1);
  return last === range.from ? longDay(range.from, locale) : rangeTitle(range.from, last, locale);
}

/** What the small month marks as on screen: the range, or in the month view the month itself (its grid also has days around it). */
export function calendarMarkedRange(view: string, date: LocalDate, range: DateRange): DateRange {
  return view === 'month' ? { from: startOfMonth(date), to: addMonths(startOfMonth(date), 1) } : range;
}

/** Every day an event touches; one that ends at midnight does not touch the day that starts there. */
export function busyDays(events: readonly SchedulerEvent[]): ReadonlySet<LocalDate> {
  const days = new Set<LocalDate>();
  for (const event of events) {
    const last = lastDay(event);
    for (let day = dateOf(event.start); day <= last; day = addDays(day, 1)) days.add(day);
  }
  return days;
}

function lastDay(event: SchedulerEvent): LocalDate {
  const last = dateOf(event.end);
  return event.end.endsWith('T00:00') && event.end > event.start ? addDays(last, -1) : last;
}

/** The events of the calendars that are on and that touch `range`. */
export function eventsOnScreen(events: readonly SchedulerEvent[], range: DateRange, hidden: readonly string[]): readonly SchedulerEvent[] {
  return events.filter((event) => !hidden.includes(event.calendarId) && overlapsRange(event.start, event.end, range));
}
