import { formatOffset, isValidTimeZone, zonedInstant, zonedParts } from 'optimus-ext/time-range';
import { dateOf, timeOf } from './scheduler-dates';
import type { LocalDateTime, SchedulerEvent } from './scheduler-model';

/**
 * Time zones, pure. Events are stored as wall-clock moments in the viewer's own zone (`homeZone`);
 * a page that shows them in another zone converts them on the way in (`zonedEvent`) and back on
 * the way out — the scheduler itself only ever sees wall-clock moments. All-day items are dates,
 * not moments, and stay on their days in every zone.
 */

/** The zones a viewer can switch to, besides their own (`local`). */
export const DISPLAY_ZONES = ['local', 'UTC', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Kolkata', 'Asia/Tokyo'] as const;

/** The browser's own zone, where the events' wall-clock moments are. */
export function homeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** `local` → the browser's zone; an unknown name → the browser's zone too. */
export function resolveZone(zone: string): string {
  return zone !== 'local' && isValidTimeZone(zone) ? zone : homeZone();
}

/** The same instant on another zone's wall clock. */
export function convertMoment(moment: LocalDateTime, from: string, to: string): LocalDateTime {
  if (from === to) return moment;
  const instant = zonedInstant(dateOf(moment), timeOf(moment), from);
  if (instant === null) return moment;
  const { date, time } = zonedParts(instant, to);
  return `${date}T${time}`;
}

/** An event as `to`'s wall clock shows it; all-day items keep their days. */
export function zonedEvent<T extends Pick<SchedulerEvent, 'start' | 'end' | 'allDay'>>(event: T, from: string, to: string): T {
  if (from === to || event.allDay) return event;
  return { ...event, start: convertMoment(event.start, from, to), end: convertMoment(event.end, from, to) };
}

/** `New York (UTC-04:00)`, or `UTC` — a zone by its city and its offset at `now`. */
export function zoneLabel(zone: string, now: number = Date.now()): string {
  if (zone === 'UTC') return 'UTC';
  return `${cityOf(zone)} (UTC${formatOffset(now, zone)})`;
}

/** `Europe/Amsterdam` → `Amsterdam`, `America/New_York` → `New York`. */
export function cityOf(zone: string): string {
  return (zone.split('/').pop() ?? zone).replace(/_/g, ' ');
}

/** The wall clock in `zone` at `now`: its date and `HH:MM`. */
export function wallClock(zone: string, now: number = Date.now()): { readonly date: string; readonly time: string } {
  return zonedParts(now, zone);
}
