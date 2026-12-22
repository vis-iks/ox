import { Component, signal } from '@angular/core';
import { OxSchedulerEvent, OxSchedulerResource, type EventMove, type SchedulerCalendar, type SchedulerEvent, type SchedulerResource, type SlotPick } from 'optimus-ext/scheduler';
import { OxSchedulerTimeGrid } from 'optimus-ext/scheduler-time-grid';

const CALENDARS: readonly SchedulerCalendar[] = [
  { id: 'work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'team', hue: 'violet', icon: 'pi pi-users' },
  { id: 'home', hue: 'green', icon: 'pi pi-home' },
];
const ROOMS: readonly SchedulerResource[] = [
  { id: 'aula', name: 'Aula', icon: 'pi pi-building', capacity: 12 },
  { id: 'cellar', name: 'Cellar', icon: 'pi pi-building', capacity: 4 },
];
const WEEK = ['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16'];
const event = (id: string, title: string, calendarId: string, day: string, from: string, to: string, extra: Partial<SchedulerEvent> = {}): SchedulerEvent => ({
  id,
  title,
  icon: null,
  calendarId,
  start: `${day}T${from}`,
  end: `${day}T${to}`,
  allDay: false,
  roomId: null,
  location: null,
  ...extra,
});
const EVENTS: readonly SchedulerEvent[] = [
  event('1', 'Standup', 'team', '2026-10-12', '09:00', '09:15', { roomId: 'cellar' }),
  event('2', 'Design review', 'work', '2026-10-12', '10:00', '11:30', { roomId: 'aula', location: 'Aula' }),
  event('3', 'Review notes', 'work', '2026-10-12', '11:00', '12:00', { roomId: 'cellar' }),
  event('4', 'Lunch', 'home', '2026-10-13', '12:30', '13:30'),
  event('5', 'Planning', 'work', '2026-10-14', '14:00', '16:00', { roomId: 'aula', location: 'Aula' }),
  event('6', 'Offsite', 'team', '2026-10-15', '00:00', '00:00', { allDay: true, end: '2026-10-16T00:00' }),
  event('7', 'Office', 'work', '2026-10-13', '08:30', '17:30', { background: true, readOnly: true }),
];

/**
 * Basic
 * A week with all-day items above the grid, overlapping events side by side, a backdrop behind the rest, the now-line and a click on an empty slot reported as `onSlotPick`.
 */
@Component({
  selector: 'ox-demo-scheduler-time-grid-basic',
  imports: [OxSchedulerTimeGrid],
  template: `
    <ox-scheduler-time-grid [days]="days" [events]="events" [calendars]="calendars" today="2026-10-14" [now]="615" (onSlotPick)="picked.set($event)" style="height: 28rem" />
    <p>Picked: {{ picked() ? picked()!.date + ' ' + picked()!.time : 'nothing yet' }}</p>
  `,
})
export class SchedulerTimeGridBasicDemo {
  readonly days = WEEK;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly picked = signal<SlotPick | null>(null);
}

/**
 * Move and resize
 * Drag an event to another time or day, or pull its bottom edge. `onMove` carries the new place and `revert()`; the event stays drawn there until `events` shows it, or you refuse the move. With `keyboardMove`, focus an event and press Alt and the arrow keys.
 */
@Component({
  selector: 'ox-demo-scheduler-time-grid-move',
  imports: [OxSchedulerTimeGrid],
  template: `
    <ox-scheduler-time-grid [days]="days" [events]="events()" [calendars]="calendars" today="2026-10-14" [now]="615" [keyboardMove]="true" [eventHref]="href" (onMove)="move($event)" style="height: 28rem" />
    <p>{{ message() }}</p>
  `,
})
export class SchedulerTimeGridMoveDemo {
  readonly days = WEEK;
  readonly events = signal(EVENTS);
  readonly calendars = CALENDARS;
  readonly message = signal('Drag "Lunch" to 15:00 or later: that one is refused.');
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
  move(change: EventMove): void {
    if (change.id === '4' && change.start.slice(11) >= '15:00') {
      change.revert();
      this.message.set('Refused: Lunch stays at lunchtime.');
      return;
    }
    this.events.update((list) => list.map((item) => (item.id === change.id ? { ...item, start: change.start, end: change.end, roomId: change.roomId } : item)));
    this.message.set(`${change.id} now ${change.start} to ${change.end}`);
  }
}

/**
 * Resources
 * With `resources`, the grid is one column per resource on the first day, each showing what is booked on it. A drag across columns moves the booking to another resource.
 */
@Component({
  selector: 'ox-demo-scheduler-time-grid-resources',
  imports: [OxSchedulerTimeGrid],
  template: `<ox-scheduler-time-grid [days]="['2026-10-12']" [resources]="rooms" [events]="events()" [calendars]="calendars" today="2026-10-12" [now]="615" (onMove)="move($event)" style="height: 24rem" />`,
})
export class SchedulerTimeGridResourcesDemo {
  readonly rooms = ROOMS;
  readonly events = signal(EVENTS);
  readonly calendars = CALENDARS;
  move(change: EventMove): void {
    this.events.update((list) => list.map((item) => (item.id === change.id ? { ...item, start: change.start, end: change.end, roomId: change.roomId } : item)));
  }
}

/**
 * Template
 * `oxSchedulerEvent` draws what is inside each block and chip, `oxSchedulerResource` a resource's head. The link or button, the drag and the resize edge stay with the grid.
 */
@Component({
  selector: 'ox-demo-scheduler-time-grid-template',
  imports: [OxSchedulerTimeGrid, OxSchedulerEvent, OxSchedulerResource],
  template: `
    <ox-scheduler-time-grid [days]="['2026-10-12']" [resources]="rooms" [events]="events" [calendars]="calendars" today="2026-10-12" [now]="615" [eventHref]="href" style="height: 24rem">
      <ng-template oxSchedulerEvent let-view>
        <strong>{{ view.title }}</strong>
        @if (view.show.time) { <small>{{ view.time }}</small> }
      </ng-template>
      <ng-template oxSchedulerResource let-view><strong>{{ view.name }}</strong><small>{{ view.meta }}</small></ng-template>
    </ox-scheduler-time-grid>
  `,
})
export class SchedulerTimeGridTemplateDemo {
  readonly rooms = ROOMS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
}
