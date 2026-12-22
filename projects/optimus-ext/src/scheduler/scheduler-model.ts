/** A calendar day, `yyyy-mm-dd`, in the viewer's own time zone. */
export type LocalDate = string;
/** A wall-clock moment, `yyyy-mm-ddTHH:MM`, in the viewer's own time zone. */
export type LocalDateTime = string;

/** The views over time (whose day) and the views over resources (which room or lane is busy). */
export const TIME_VIEWS = ['day', 'workweek', 'week', 'month', 'year', 'agenda'] as const;
/** The views over resources: one column per resource (`rooms`) and one row per resource (`timeline`). */
export const RESOURCE_VIEWS = ['rooms', 'timeline'] as const;
/** Every view a scheduler page can offer. */
export const SCHEDULER_VIEWS = [...TIME_VIEWS, ...RESOURCE_VIEWS] as const;
export type SchedulerView = (typeof SCHEDULER_VIEWS)[number];
export type ResourceView = (typeof RESOURCE_VIEWS)[number];

/** Whether `value` names a view, for reading one from the URL. */
export function isSchedulerView(value: string | null | undefined): value is SchedulerView {
  return (SCHEDULER_VIEWS as readonly (string | null | undefined)[]).includes(value);
}

/** Whether `view` is one of the resource views. */
export function isResourceView(view: SchedulerView): view is ResourceView {
  return (RESOURCE_VIEWS as readonly SchedulerView[]).includes(view);
}

/** How much the timeline shows: one day by the hour, or a week of working days. */
export const TIMELINE_SPANS = ['day', 'week'] as const;
export type TimelineSpan = (typeof TIMELINE_SPANS)[number];

/** Whether `value` is a timeline span, for reading one from the URL. */
export function isTimelineSpan(value: string | null | undefined): value is TimelineSpan {
  return (TIMELINE_SPANS as readonly (string | null | undefined)[]).includes(value);
}

/** The days a view shows: `from` inclusive, `to` exclusive. */
export interface DateRange {
  readonly from: LocalDate;
  readonly to: LocalDate;
}

/** A resource events are booked on: a room, a person, an environment. */
export interface SchedulerResource {
  readonly id: string;
  readonly name: string;
  /** An icon, as the icon slot draws it: by default CSS classes (`pi pi-home`). */
  readonly icon: string;
  /** Seats, shown under the name when given. */
  readonly capacity?: number;
  /** A line under the name instead of the seats (a role, a count of steps). */
  readonly meta?: string;
}

/** A colour group of events (a calendar, a service); `hue` names an Optimus palette (`--p-<hue>-500`: `blue`, `violet`). */
export interface SchedulerCalendar {
  readonly id: string;
  readonly hue: string;
  /** An icon: the group's own, and its events' when they have none. */
  readonly icon: string;
}

/**
 * One event on the scheduler. Times are local wall-clock moments; `end` is exclusive. An all-day
 * event runs from `T00:00` on its first day to `T00:00` on the day after its last.
 */
export interface SchedulerEvent {
  readonly id: string;
  readonly title: string;
  /** An icon, or `null` for its calendar's icon. */
  readonly icon: string | null;
  readonly calendarId: string;
  readonly start: LocalDateTime;
  readonly end: LocalDateTime;
  readonly allDay: boolean;
  /** The resource it is booked on (a room, a person), or `null`. */
  readonly roomId: string | null;
  /** Where, when it is not one of the resources: an address, a call. */
  readonly location: string | null;
  readonly attendees?: readonly unknown[];
  /**
   * View only: never dragged or resized here, and shown like any other event. Why (a subscribed
   * calendar, someone else's meeting) is the app's to say, in its details.
   */
  readonly readOnly?: boolean;
  /**
   * Time grid: a backdrop rather than an appointment (where you were, a shift): drawn quietly at the
   * column's full width behind the other events, which sit on top of it instead of beside it.
   */
  readonly background?: boolean;
  /** Timeline: drawn hatched (a wait, a hold) instead of solid. */
  readonly pattern?: 'hatched';
  /** Timeline: a conflict, drawn with a warning edge. */
  readonly warn?: boolean;
  /** Timeline: an answer is on its way (a re-route); drawn dimmed and pulsing. */
  readonly pending?: boolean;
  /** Timeline: `false` keeps the bar where it is when the timeline is `movable` (it still opens). */
  readonly movable?: boolean;
  /** Timeline: which edges a drag may pull; none by default. */
  readonly resizable?: 'start' | 'end' | 'both';
  /** Timeline: a tooltip for the bar, instead of the title and time. */
  readonly hint?: string;
}

/** An event's new place after a drag or a keyboard move: when, and (in the rooms view) which resource. */
export interface EventChange {
  readonly id: string;
  readonly start: LocalDateTime;
  readonly end: LocalDateTime;
  readonly roomId: string | null;
}

/**
 * A drop on the time grid. The grid keeps drawing the event at its new place until its `events`
 * input shows it there (the page saved and re-read) — no jump back while that takes. A page that
 * refuses the move (or whose save fails) calls `revert()`, and the event goes back at once.
 */
export interface EventMove extends EventChange {
  readonly revert: () => void;
}

/** An empty slot picked for a new event: its day, half hour and (in the rooms view) resource. */
export interface SlotPick {
  readonly date: LocalDate;
  readonly time: string;
  /** The resource whose column (or row) was clicked, in the resource views. */
  readonly roomId?: string | null;
  /** The minute under the pointer (since midnight, not snapped), in the timeline. */
  readonly minute?: number;
}

/** A link between two resources at one moment (a meeting of two people): the timeline draws a line across their rows. */
export interface SchedulerLink {
  readonly id: string;
  readonly at: LocalDateTime;
  readonly fromId: string;
  readonly toId: string;
  /** A conflict: drawn in the warning colour. */
  readonly warn?: boolean;
}
