import { addDays, dateOf, timeOf } from './scheduler-dates';
import type { LocalDate, LocalDateTime, SchedulerCalendar, SchedulerEvent } from './scheduler-model';

/**
 * Dates said in a locale through `Intl` (cached formatters). A `LocalDate` is formatted as a UTC
 * midnight in UTC, so no time zone can move it to another day.
 */
const formats = new Map<string, Intl.DateTimeFormat>();

/** `new Intl.DateTimeFormat(locale, options)`, built once per locale and options. */
function dateTimeFormat(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (format === undefined) {
    format = new Intl.DateTimeFormat(locale, options);
    formats.set(key, format);
  }
  return format;
}

function utc(date: LocalDate): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function format(date: LocalDate, locale: string, options: Intl.DateTimeFormatOptions): string {
  return dateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(utc(date));
}

/** `Mon` */
export function weekdayShort(date: LocalDate, locale: string): string {
  return format(date, locale, { weekday: 'short' });
}

/** `M` — the mini month's column heads. */
export function weekdayNarrow(date: LocalDate, locale: string): string {
  return format(date, locale, { weekday: 'narrow' });
}

/** `October 2026` */
export function monthTitle(date: LocalDate, locale: string): string {
  return format(date, locale, { month: 'long', year: 'numeric' });
}

/** `Monday 12 October 2026` */
export function longDay(date: LocalDate, locale: string): string {
  return format(date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** `12 Oct` */
export function shortDay(date: LocalDate, locale: string): string {
  return format(date, locale, { day: 'numeric', month: 'short' });
}

/** `12 – 18 Oct 2026`, or across months `28 Sep – 4 Oct 2026` — the toolbar's title for a week. */
export function rangeTitle(from: LocalDate, lastDay: LocalDate, locale: string): string {
  return dateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatRange(utc(from), utc(lastDay));
}

/**
 * A wall-clock time as the viewer reads clocks: `09:30` on a 24-hour clock, `9:30 AM` (in the
 * locale's words) on a 12-hour one.
 */
export function clockTime(time: string, locale: string, hour12: boolean): string {
  if (!hour12) return time;
  const [h, m] = time.split(':').map(Number);
  return dateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 0, 1, h, m)));
}

/** An hour on an axis: `09:00`, or `9 AM` on a 12-hour clock. */
export function clockHour(hour: number, locale: string, hour12: boolean): string {
  if (!hour12) return `${String(hour).padStart(2, '0')}:00`;
  return dateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 0, 1, hour)));
}

/** `09:00–09:30`, or `9:00 AM – 9:30 AM` on a 12-hour clock. */
export function timeSpan(start: LocalDateTime, end: LocalDateTime, locale: string, hour12: boolean): string {
  return hour12 ? `${clockTime(timeOf(start), locale, true)} – ${clockTime(timeOf(end), locale, true)}` : `${timeOf(start)}–${timeOf(end)}`;
}

/** `09:00–09:30`, or for an all-day item its days. */
export function meetingWhen(meeting: SchedulerEvent, locale: string, hour12 = false): string {
  if (meeting.allDay) {
    const last = addDays(dateOf(meeting.end), -1);
    return last === dateOf(meeting.start) ? longDay(last, locale) : `${shortDay(dateOf(meeting.start), locale)} – ${shortDay(last, locale)}`;
  }
  const sameDay = dateOf(meeting.start) === dateOf(meeting.end);
  const startDay = longDay(dateOf(meeting.start), locale);
  const time = (moment: LocalDateTime): string => clockTime(timeOf(moment), locale, hour12);
  return sameDay
    ? `${startDay} · ${timeSpan(meeting.start, meeting.end, locale, hour12)}`
    : `${startDay} ${time(meeting.start)} – ${longDay(dateOf(meeting.end), locale)} ${time(meeting.end)}`;
}

/** An event's icon: its own, else its calendar's, else `fallback`. */
export function iconOf(calendars: readonly SchedulerCalendar[], meeting: Pick<SchedulerEvent, 'icon' | 'calendarId'>, fallback = 'pi pi-calendar'): string {
  return meeting.icon ?? calendars.find((calendar) => calendar.id === meeting.calendarId)?.icon ?? fallback;
}

/** The CSS colour of a calendar (`--p-blue-500`), or the primary colour when it is unknown. */
export function hueOf(calendars: readonly SchedulerCalendar[], id: string): string {
  const hue = calendars.find((calendar) => calendar.id === id)?.hue;
  return hue ? `var(--p-${hue}-500)` : 'var(--p-primary-color)';
}

/** `October`: a month's name, from any day of it. */
export function monthName(date: LocalDate, locale: string): string {
  return format(date, locale, { month: 'long' });
}
