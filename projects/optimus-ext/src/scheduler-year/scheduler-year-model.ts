import { addDays, addMonths, dateOf, dayList, viewRange, weekdayOf } from 'optimus-ext/scheduler';
import type { LocalDate, SchedulerEvent } from 'optimus-ext/scheduler';

/** The busiest tint: none, one, two, three, four or more events. */
export const YEAR_LEVELS = 4;

/** One day of a small month. */
export interface YearDay {
  readonly day: LocalDate;
  /** The day of the month. */
  readonly number: number;
  /** A day of the neighbouring months that fills the six weeks; drawn blank. */
  readonly outside: boolean;
  readonly today: boolean;
  /** How many events touch it. */
  readonly count: number;
  /** The busy tint, `0` to `YEAR_LEVELS`. */
  readonly level: number;
}

/** One small month: six weeks of days. */
export interface YearMonth {
  /** `yyyy-mm`. */
  readonly key: string;
  /** Its first day. */
  readonly month: LocalDate;
  readonly days: readonly YearDay[];
}

/** Events per day; an event of several days counts on every day it touches. */
export function eventsPerDay(events: readonly SchedulerEvent[]): ReadonlyMap<LocalDate, number> {
  const counts = new Map<LocalDate, number>();
  for (const event of events) {
    const last = event.end.endsWith('T00:00') && event.end > event.start ? addDays(dateOf(event.end), -1) : dateOf(event.end);
    for (let day = dateOf(event.start); day <= last; day = addDays(day, 1)) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return counts;
}

/** The twelve months of `date`'s year, each as six weeks, with each day's event count and tint. */
export function yearMonths(date: LocalDate, events: readonly SchedulerEvent[], today: LocalDate): readonly YearMonth[] {
  const counts = eventsPerDay(events);
  const first = `${date.slice(0, 4)}-01-01`;
  return Array.from({ length: 12 }, (_, index) => {
    const month = addMonths(first, index);
    const key = month.slice(0, 7);
    return {
      key,
      month,
      days: dayList(viewRange('month', month)).map((day): YearDay => {
        const count = counts.get(day) ?? 0;
        return { day, number: Number(day.slice(8)), outside: day.slice(0, 7) !== key, today: day === today, count, level: Math.min(count, YEAR_LEVELS) };
      }),
    };
  });
}

/** Where an arrow key (or Home or End) takes the focus from `from`: a day or a week, the week's ends; `null` for any other key. */
export function yearKeyTarget(from: LocalDate, key: string): LocalDate | null {
  const offset: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (offset[key] !== undefined) return addDays(from, offset[key]);
  if (key === 'Home' || key === 'End') return addDays(from, key === 'Home' ? -weekdayOf(from) : 6 - weekdayOf(from));
  return null;
}
