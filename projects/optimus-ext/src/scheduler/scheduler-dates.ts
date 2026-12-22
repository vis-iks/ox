import type { SchedulerView, DateRange, LocalDate, LocalDateTime, SchedulerEvent, TimelineSpan } from './scheduler-model';

/**
 * Calendar arithmetic on plain `yyyy-mm-dd` strings, pure and DST-safe: a day is a day whatever the
 * clock does that night, because days are counted in UTC and never converted to instants. Weeks
 * start on Monday.
 */

const pad = (n: number): string => String(n).padStart(2, '0');

function toUtc(date: LocalDate): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(date: Date): LocalDate {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Whether `value` is a real calendar day written `yyyy-mm-dd` (`2026-02-30` is not). */
export function isLocalDate(value: string | null | undefined): value is LocalDate {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return fromUtc(toUtc(value)) === value;
}

/** Today in the viewer's own time zone. */
export function todayLocal(now: Date = new Date()): LocalDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Minutes since local midnight. */
export function nowMinutes(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** `date` moved by `days` calendar days (negative goes back). */
export function addDays(date: LocalDate, days: number): LocalDate {
  const utc = toUtc(date);
  utc.setUTCDate(utc.getUTCDate() + days);
  return fromUtc(utc);
}

/** Months forward or back, the day clamped to the target month's length (31 Jan + 1 → 28/29 Feb). */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const [y, m, d] = date.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return fromUtc(first);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayOf(date: LocalDate): number {
  return (toUtc(date).getUTCDay() + 6) % 7;
}

/** The Monday of the week `date` falls in. */
export function startOfWeek(date: LocalDate): LocalDate {
  return addDays(date, -weekdayOf(date));
}

/** The first day of the month `date` falls in. */
export function startOfMonth(date: LocalDate): LocalDate {
  return `${date.slice(0, 7)}-01`;
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

/** Every day of `range`, `from` inclusive and `to` exclusive. */
export function dayList(range: DateRange): readonly LocalDate[] {
  return Array.from({ length: daysBetween(range.from, range.to) }, (_, i) => addDays(range.from, i));
}

/**
 * The days a view shows around `date`: a day, Mon–Fri, Mon–Sun, the 6 × 7 month grid, or two weeks
 * from `date` for the agenda, or the calendar year. The rooms view is a day; the timeline a day or a week, by its `span`.
 */
export function viewRange(view: SchedulerView, date: LocalDate, span: TimelineSpan = 'day'): DateRange {
  switch (view) {
    case 'day':
    case 'rooms':
      return { from: date, to: addDays(date, 1) };
    case 'timeline':
      return span === 'week' ? { from: startOfWeek(date), to: addDays(startOfWeek(date), 7) } : { from: date, to: addDays(date, 1) };
    case 'workweek':
      return { from: startOfWeek(date), to: addDays(startOfWeek(date), 5) };
    case 'week':
      return { from: startOfWeek(date), to: addDays(startOfWeek(date), 7) };
    case 'month': {
      const from = startOfWeek(startOfMonth(date));
      return { from, to: addDays(from, 42) };
    }
    case 'year':
      return { from: `${date.slice(0, 4)}-01-01`, to: `${Number(date.slice(0, 4)) + 1}-01-01` };
    case 'agenda':
      return { from: date, to: addDays(date, AGENDA_DAYS) };
  }
}

/** How many days the agenda lists, and steps by. */
export const AGENDA_DAYS = 14;

/** The same view one period earlier (`-1`) or later (`1`). */
export function shiftDate(view: SchedulerView, date: LocalDate, direction: 1 | -1, span: TimelineSpan = 'day'): LocalDate {
  if (view === 'day' || view === 'rooms' || (view === 'timeline' && span === 'day')) return addDays(date, direction);
  if (view === 'month') return addMonths(date, direction);
  if (view === 'year') return addMonths(date, 12 * direction);
  if (view === 'agenda') return addDays(date, AGENDA_DAYS * direction);
  return addDays(date, 7 * direction);
}

/** The day part of a wall-clock moment. */
export function dateOf(moment: LocalDateTime): LocalDate {
  return moment.slice(0, 10);
}

/** The `HH:MM` part of a wall-clock moment. */
export function timeOf(moment: LocalDateTime): string {
  return moment.slice(11, 16);
}

/** The wall-clock moment at `time` (`HH:MM`) on `date`. */
export function at(date: LocalDate, time: string): LocalDateTime {
  return `${date}T${time}`;
}

/** `09:30` → 570. */
export function minutesOfTime(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** 570 → `09:30`; 1440 and over stays `24:00`-free by capping at `23:59`. */
export function timeOfMinutes(minutes: number): string {
  const clamped = Math.max(0, Math.min(minutes, 23 * 60 + 59));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

/** Whether `[start, end)` touches `day` at all. */
export function overlapsDay(start: LocalDateTime, end: LocalDateTime, day: LocalDate): boolean {
  return start < at(addDays(day, 1), '00:00') && end > at(day, '00:00');
}

/** Whether `[start, end)` touches the range. */
export function overlapsRange(start: LocalDateTime, end: LocalDateTime, range: DateRange): boolean {
  return start < at(range.to, '00:00') && end > at(range.from, '00:00');
}

/** Minutes from `start` to `end`, across days (wall-clock, as the grid draws them). */
export function minutesBetween(start: LocalDateTime, end: LocalDateTime): number {
  return daysBetween(dateOf(start), dateOf(end)) * 24 * 60 + minutesOfTime(timeOf(end)) - minutesOfTime(timeOf(start));
}

/**
 * Whether a time grid draws an item in its all-day row: an all-day item, or a timed one of a day
 * or longer. A shorter one past midnight (a night, 22:00–07:00) is drawn in each day's column.
 */
export function inAllDayRow(item: Pick<SchedulerEvent, 'allDay' | 'start' | 'end'>): boolean {
  return item.allDay || minutesBetween(item.start, item.end) >= 24 * 60;
}

/** Minutes after midnight on `day` that `moment` falls at, clipped to the day. */
export function minutesOnDay(moment: LocalDateTime, day: LocalDate): number {
  if (dateOf(moment) < day) return 0;
  if (dateOf(moment) > day) return 24 * 60;
  return minutesOfTime(timeOf(moment));
}
