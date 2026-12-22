import { overlapsDay, sortedForDay, weekdayOf } from 'optimus-ext/scheduler';
import type { LocalDate, SchedulerEvent } from 'optimus-ext/scheduler';

/** How many events a day cell lists before "+N more". */
export const MONTH_EVENTS_PER_DAY = 3;

/** One day cell of the month grid. */
export interface MonthCell {
  readonly day: LocalDate;
  /** The day of the month. */
  readonly number: number;
  /** In the month the grid is about; the days around it are muted. */
  readonly inMonth: boolean;
  readonly today: boolean;
  /** The events listed in the cell: all-day first, then by start. */
  readonly shown: readonly SchedulerEvent[];
  /** How many more there are than `shown`. */
  readonly more: number;
}

/**
 * The cells of a month grid for `days`: each day's events in reading order, the first `perDay`
 * of them shown and the rest counted. Days outside `month` are marked so they can be muted.
 */
export function monthCells(days: readonly LocalDate[], month: LocalDate, events: readonly SchedulerEvent[], today: LocalDate, perDay = MONTH_EVENTS_PER_DAY): readonly MonthCell[] {
  return days.map((day) => {
    const all = sortedForDay(events.filter((event) => overlapsDay(event.start, event.end, day)));
    return {
      day,
      number: Number(day.slice(8)),
      inMonth: day.slice(0, 7) === month.slice(0, 7),
      today: day === today,
      shown: all.slice(0, perDay),
      more: Math.max(0, all.length - perDay),
    };
  });
}

/** Whether a day of the grid is a Saturday or Sunday. */
export function isWeekend(day: LocalDate): boolean {
  return weekdayOf(day) >= 5;
}
