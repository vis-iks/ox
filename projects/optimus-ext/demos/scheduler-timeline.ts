import { Component, signal } from '@angular/core';
import { OxSchedulerEvent, OxSchedulerResource, type EventChange, type EventMove, type SchedulerCalendar, type SchedulerEvent, type SchedulerResource, type SlotPick } from 'optimus-ext/scheduler';
import { OxSchedulerTimeline } from 'optimus-ext/scheduler-timeline';

const CALENDARS: readonly SchedulerCalendar[] = [
  { id: 'work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'team', hue: 'violet', icon: 'pi pi-users' },
  { id: 'home', hue: 'green', icon: 'pi pi-home' },
];
const ROOMS: readonly SchedulerResource[] = [
  { id: 'aula', name: 'Aula', icon: 'pi pi-building', capacity: 12 },
  { id: 'cellar', name: 'Cellar', icon: 'pi pi-building', capacity: 4 },
  { id: 'roof', name: 'Roof terrace', icon: 'pi pi-sun', meta: 'Summer only' },
];
const DAY = { from: '2026-10-12', to: '2026-10-13' };
const WEEK = { from: '2026-10-12', to: '2026-10-17' };
const event = (id: string, title: string, calendarId: string, roomId: string, from: string, to: string, extra: Partial<SchedulerEvent> = {}, day = '2026-10-12'): SchedulerEvent => ({
  id,
  title,
  icon: null,
  calendarId,
  start: `${day}T${from}`,
  end: `${day}T${to}`,
  allDay: false,
  roomId,
  location: null,
  ...extra,
});
const EVENTS: readonly SchedulerEvent[] = [
  event('1', 'Standup', 'team', 'cellar', '09:00', '09:30', { movable: true, resizable: 'both' }),
  event('2', 'Design review', 'work', 'aula', '10:00', '12:00', { movable: true, resizable: 'both' }),
  event('3', 'Review notes', 'work', 'aula', '11:00', '12:30', { movable: true, resizable: 'both' }),
  event('4', 'Lunch', 'home', 'roof', '12:30', '13:30', { movable: true, resizable: 'both' }),
  event('5', 'Maintenance', 'team', 'cellar', '14:00', '17:00', { readOnly: true, pattern: 'hatched', warn: true }),
  event('6', 'Planning', 'work', 'aula', '09:00', '11:00', {}, '2026-10-14'),
];

/**
 * Basic
 * A row per resource, time across, overlapping bookings stacked into lanes, a hatched read-only booking and the now-line. A click on empty space is reported as `onSlotPick`.
 */
@Component({
  selector: 'ox-demo-scheduler-timeline-basic',
  imports: [OxSchedulerTimeline],
  template: `
    <ox-scheduler-timeline [range]="day" [resources]="rooms" [events]="events" [calendars]="calendars" today="2026-10-12" [now]="615" (onSlotPick)="picked.set($event)" style="height: 18rem" />
    <p>Picked: {{ picked() ? picked()!.date + ' ' + picked()!.time + ' in ' + picked()!.roomId : 'nothing yet' }}</p>
  `,
})
export class SchedulerTimelineBasicDemo {
  readonly day = DAY;
  readonly rooms = ROOMS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly picked = signal<SlotPick | null>(null);
}

/**
 * Move and resize
 * With `movable`, drag a bar along the row and pull its edges; Alt and the arrow keys do the same from the keyboard. `onDrag` follows the pull, `onMove` carries the new place and `revert()`: Lunch is refused after 15:00.
 */
@Component({
  selector: 'ox-demo-scheduler-timeline-move',
  imports: [OxSchedulerTimeline],
  template: `
    <ox-scheduler-timeline [range]="day" [resources]="rooms" [events]="events()" [calendars]="calendars" today="2026-10-12" [now]="615" [movable]="true" [eventHref]="href" (onDrag)="dragging.set($event)" (onMove)="move($event)" style="height: 18rem" />
    <p>{{ dragging() ? 'Pulling ' + dragging()!.id + ' to ' + dragging()!.start : message() }}</p>
  `,
})
export class SchedulerTimelineMoveDemo {
  readonly day = DAY;
  readonly rooms = ROOMS;
  readonly events = signal(EVENTS);
  readonly calendars = CALENDARS;
  readonly dragging = signal<EventChange | null>(null);
  readonly message = signal('Drag a bar.');
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
  move(change: EventMove): void {
    if (change.id === '4' && change.start.slice(11) >= '15:00') {
      change.revert();
      this.message.set('Refused: Lunch stays at lunchtime.');
      return;
    }
    this.events.update((list) => list.map((item) => (item.id === change.id ? { ...item, start: change.start, end: change.end } : item)));
    this.message.set(`${change.id} now ${change.start.slice(11)} to ${change.end.slice(11)}`);
  }
}

/**
 * Week and playhead
 * The `week` span puts the working hours of each day side by side, with day heads that link to that day. A `playhead` is a line shared with something else (a map's clock): click or drag along the axis to move it.
 */
@Component({
  selector: 'ox-demo-scheduler-timeline-week',
  imports: [OxSchedulerTimeline],
  template: `
    <ox-scheduler-timeline [range]="week" span="week" [resources]="rooms" [events]="events" [calendars]="calendars" today="2026-10-14" [now]="615" [playhead]="playhead()" [dayHref]="dayHref" (onSlotPick)="scrub($event)" [hourRem]="3" style="height: 18rem" />
    <p>Playhead: {{ playhead() }}</p>
  `,
})
export class SchedulerTimelineWeekDemo {
  readonly week = WEEK;
  readonly rooms = ROOMS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly playhead = signal('2026-10-14T09:30');
  readonly dayHref = (day: string): string => `#/day/${day}`;
  scrub(pick: SlotPick): void {
    if (pick.minute !== undefined) this.playhead.set(`${pick.date}T${pick.time}`);
  }
}

/**
 * Template
 * `oxSchedulerEvent` draws what is inside each bar, `oxSchedulerResource` a resource's cell. The link or button, the pull and the grips stay with the timeline.
 */
@Component({
  selector: 'ox-demo-scheduler-timeline-template',
  imports: [OxSchedulerTimeline, OxSchedulerEvent, OxSchedulerResource],
  template: `
    <ox-scheduler-timeline [range]="day" [resources]="rooms" [events]="events" [calendars]="calendars" today="2026-10-12" [now]="615" [eventHref]="href" style="height: 18rem">
      <ng-template oxSchedulerEvent let-view>
        <strong>{{ view.title }}</strong>
        @if (view.show.time) { <small>{{ view.time }}</small> }
      </ng-template>
      <ng-template oxSchedulerResource let-view><strong>{{ view.name }}</strong><small>{{ view.meta }}</small></ng-template>
    </ox-scheduler-timeline>
  `,
})
export class SchedulerTimelineTemplateDemo {
  readonly day = DAY;
  readonly rooms = ROOMS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
}
