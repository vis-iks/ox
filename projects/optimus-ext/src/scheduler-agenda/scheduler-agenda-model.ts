import { overlapsDay, sortedForDay } from 'optimus-ext/scheduler';
import type { LocalDate, SchedulerEvent } from 'optimus-ext/scheduler';

/** One day of the agenda: its events in reading order. */
export interface AgendaGroup {
  readonly day: LocalDate;
  readonly today: boolean;
  /** Before today. */
  readonly past: boolean;
  /** All-day events first, then by start. */
  readonly events: readonly SchedulerEvent[];
}

/** The days of `days` that have events, each with them in reading order; days without are left out. */
export function agendaGroups(days: readonly LocalDate[], events: readonly SchedulerEvent[], today: LocalDate): readonly AgendaGroup[] {
  return days
    .map((day) => ({ day, today: day === today, past: day < today, events: sortedForDay(events.filter((event) => overlapsDay(event.start, event.end, day))) }))
    .filter((group) => group.events.length > 0);
}
