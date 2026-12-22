import { clockTime, hueOf, iconOf, timeSpan } from './scheduler-format';
import type { SchedulerCalendar, SchedulerEvent, SchedulerResource } from './scheduler-model';
import type { SchedulerEventShow, SchedulerEventView, SchedulerPart } from './scheduler-slots';

/** What `eventView` needs besides the event. */
export interface EventViewOptions {
  readonly part: SchedulerPart;
  readonly calendars: readonly SchedulerCalendar[];
  readonly resources?: readonly SchedulerResource[];
  readonly locale: string;
  readonly hour12: boolean;
  readonly openId?: string | null;
  readonly dragging?: boolean;
  readonly href?: string | null;
  readonly show: SchedulerEventShow;
  /** The icon of an event whose calendar has none. */
  readonly fallbackIcon?: string;
  /** Show only the start (`9:30`) instead of the span (`9:30–10:15`). */
  readonly startOnly?: boolean;
}

/** An event with its words, colour and icon resolved: what `oxSchedulerEvent` templates get. */
export function eventView(event: SchedulerEvent, options: EventViewOptions): SchedulerEventView {
  const { calendars, locale, hour12 } = options;
  return {
    event,
    part: options.part,
    title: event.title,
    icon: iconOf(calendars, event, options.fallbackIcon),
    hue: hueOf(calendars, event.calendarId),
    time: event.allDay ? null : options.startOnly ? clockTime(event.start.slice(11, 16), locale, hour12) : timeSpan(event.start, event.end, locale, hour12),
    where: options.resources?.find((resource) => resource.id === event.roomId)?.name ?? event.location,
    people: event.attendees?.length ?? 0,
    open: event.id === options.openId,
    dragging: options.dragging ?? false,
    show: { ...options.show, time: options.show.time && !event.allDay },
    href: options.href ?? null,
  };
}

/** The events of a day in the order lists read them: all-day items first, then by start. */
export function sortedForDay<T extends Pick<SchedulerEvent, 'allDay' | 'start'>>(events: readonly T[]): T[] {
  return [...events].sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start));
}
