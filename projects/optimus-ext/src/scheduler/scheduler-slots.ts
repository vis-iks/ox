import { Directive, TemplateRef, inject } from '@angular/core';
import type { LocalDate, SchedulerEvent, SchedulerResource } from './scheduler-model';

/** Which view an event is drawn in, so one template can serve several; `time-grid-all-day` is the chip in the row above a time grid's columns. */
export type SchedulerPart = 'month' | 'time-grid' | 'time-grid-all-day' | 'timeline' | 'agenda';

/** What an event's default look would show at the room it has: a template may follow it or ignore it. */
export interface SchedulerEventShow {
  /** The icon before the title. */
  readonly icon: boolean;
  /** The time span: always `false` for an all-day event, and where the block is too small for it. */
  readonly time: boolean;
  /** The place line (the resource's name, or the location). */
  readonly where: boolean;
}

/** An event with its words, colour and room resolved, for a template that draws it. */
export interface SchedulerEventView {
  readonly event: SchedulerEvent;
  /** The view that draws it. */
  readonly part: SchedulerPart;
  readonly title: string;
  /** Its own icon, else its calendar's, else the default one. */
  readonly icon: string;
  /** The calendar's CSS colour (`var(--p-blue-500)`); the primary colour for an unknown calendar. */
  readonly hue: string;
  /** `09:00–09:30` as the viewer reads clocks, `null` for an all-day event. */
  readonly time: string | null;
  /** The resource's name, else the location; `null` for neither. */
  readonly where: string | null;
  /** The number of guests. */
  readonly people: number;
  /** It is the event the page has open. */
  readonly open: boolean;
  /** It is being dragged or pulled right now. */
  readonly dragging: boolean;
  /** What the default look shows in the room the event has. */
  readonly show: SchedulerEventShow;
  /** Where it opens, `null` when it has no address (then it is a button). */
  readonly href: string | null;
}
/** The context of `oxSchedulerEvent`. */
export interface SchedulerEventContext {
  readonly $implicit: SchedulerEventView;
}

/**
 * Draws what is inside an event: the block in the time grid, the pill in the month, the bar in the
 * timeline, the row in the agenda. The element around it keeps the link or button role, the keys,
 * the drag and the resize handles; `view.show` says what the default look would draw at that size.
 */
@Directive({ selector: 'ng-template[oxSchedulerEvent]' })
export class OxSchedulerEvent {
  readonly template = inject<TemplateRef<SchedulerEventContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSchedulerEvent, context: unknown): context is SchedulerEventContext {
    void context;
    return true;
  }
}

/** The context of `oxSchedulerIcon`: the icon as the data names it, and the size the default look draws it at. */
export interface SchedulerIconContext {
  readonly $implicit: string;
  /** Pixels. */
  readonly size: number;
}

/**
 * Draws every icon of the scheduler (an event's, a resource's) from its name, so an app with its own
 * icon set (Material Symbols, an SVG sprite) draws them instead of the default CSS classes.
 */
@Directive({ selector: 'ng-template[oxSchedulerIcon]' })
export class OxSchedulerIcon {
  readonly template = inject<TemplateRef<SchedulerIconContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSchedulerIcon, context: unknown): context is SchedulerIconContext {
    void context;
    return true;
  }
}

/** A resource with its words resolved, for a template that draws its head. */
export interface SchedulerResourceView {
  readonly resource: SchedulerResource;
  readonly name: string;
  readonly icon: string;
  /** The line under the name: its `meta`, else "Capacity 12"; `null` for neither. */
  readonly meta: string | null;
}
/** The context of `oxSchedulerResource`. */
export interface SchedulerResourceContext {
  readonly $implicit: SchedulerResourceView;
}

/**
 * Draws a resource's head: the column head in the time grid's rooms view, the first cell of a row in
 * the timeline. The cell keeps its place and size.
 */
@Directive({ selector: 'ng-template[oxSchedulerResource]' })
export class OxSchedulerResource {
  readonly template = inject<TemplateRef<SchedulerResourceContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSchedulerResource, context: unknown): context is SchedulerResourceContext {
    void context;
    return true;
  }
}

/** A click (or Enter) on an event. A link follows its `href` unless the listener calls `originalEvent.preventDefault()`: that is how an app routes it. */
export interface SchedulerEventClick {
  readonly event: SchedulerEvent;
  readonly href: string | null;
  readonly originalEvent: MouseEvent | KeyboardEvent;
}

/** A click on a day's number or name. A link follows its `href` unless the listener calls `originalEvent.preventDefault()`. */
export interface SchedulerDayClick {
  readonly date: LocalDate;
  readonly href: string | null;
  readonly originalEvent: MouseEvent;
}
