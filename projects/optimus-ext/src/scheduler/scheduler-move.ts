import type { EventChange, LocalDateTime, SchedulerEvent } from './scheduler-model';

/** Drag and keyboard moves snap to this many minutes. */
export const SNAP_MINUTES = 15;

const two = (n: number): string => String(n).padStart(2, '0');

/** Minutes since the epoch of a local wall-clock moment (the viewer's time zone). */
export function toMinutes(moment: LocalDateTime): number {
  const [date, time = '00:00'] = moment.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return Math.round(new Date(y, m - 1, d, h, min).getTime() / 60_000);
}

/** The local wall-clock moment `minutes` after the epoch. */
export function fromMinutes(minutes: number): LocalDateTime {
  const date = new Date(minutes * 60_000);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** `minutes` rounded to the nearest `step`. */
export function snap(minutes: number, step = SNAP_MINUTES): number {
  return Math.round(minutes / step) * step;
}

/** `moment` on the calendar day `days` later, at the same wall-clock time (daylight saving kept). */
function plusDays(moment: LocalDateTime, days: number): LocalDateTime {
  if (!days) return moment;
  const [date, time] = moment.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(y, m - 1, d + days, 12);
  return `${next.getFullYear()}-${two(next.getMonth() + 1)}-${two(next.getDate())}T${time}`;
}

/** The meeting moved by `days` (calendar days) and then `minutes`, its length kept. */
export function moved(meeting: Pick<SchedulerEvent, 'start' | 'end'>, minutes: number, days = 0): { start: LocalDateTime; end: LocalDateTime } {
  const shift = (moment: LocalDateTime): LocalDateTime => fromMinutes(toMinutes(plusDays(moment, days)) + minutes);
  return { start: shift(meeting.start), end: shift(meeting.end) };
}

/** The meeting with its end moved by `minutes`, never shorter than one snap. */
export function resized(meeting: Pick<SchedulerEvent, 'start' | 'end'>, minutes: number): { start: LocalDateTime; end: LocalDateTime } {
  const start = toMinutes(meeting.start);
  const end = Math.max(start + SNAP_MINUTES, toMinutes(meeting.end) + minutes);
  return { start: meeting.start, end: fromMinutes(end) };
}

/** Another meeting already in `roomId` during the change, if any: a room cannot be double-booked. */
export function roomConflict(meetings: readonly SchedulerEvent[], change: EventChange): SchedulerEvent | null {
  if (!change.roomId) return null;
  const start = toMinutes(change.start);
  const end = toMinutes(change.end);
  return meetings.find((other) => other.id !== change.id && other.roomId === change.roomId && !other.allDay && toMinutes(other.start) < end && toMinutes(other.end) > start) ?? null;
}
