import { Component, signal } from '@angular/core';
import { OxSchedulerEvent, type SchedulerCalendar, type SchedulerEvent, type SchedulerResource, dayList, viewRange } from 'optimus-ext/scheduler';
import { OxSchedulerAgenda } from 'optimus-ext/scheduler-agenda';

const CALENDARS: readonly SchedulerCalendar[] = [
  { id: 'work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'team', hue: 'violet', icon: 'pi pi-users' },
  { id: 'home', hue: 'green', icon: 'pi pi-home' },
];
const ROOMS: readonly SchedulerResource[] = [{ id: 'aula', name: 'Aula', icon: 'pi pi-building', capacity: 12 }];
const event = (id: string, title: string, calendarId: string, day: string, from: string, to: string, extra: Partial<SchedulerEvent> = {}): SchedulerEvent => ({
  id,
  title,
  icon: null,
  calendarId,
  start: `2026-10-${day}T${from}`,
  end: `2026-10-${day}T${to}`,
  allDay: false,
  roomId: null,
  location: null,
  ...extra,
});
const EVENTS: readonly SchedulerEvent[] = [
  event('1', 'Standup', 'team', '14', '09:00', '09:15', { attendees: [1, 2, 3, 4] }),
  event('2', 'Design review', 'work', '14', '10:00', '11:30', { roomId: 'aula', attendees: [1, 2] }),
  event('3', 'Lunch', 'home', '15', '12:30', '13:30', { location: 'Café Noord' }),
  event('4', 'Offsite', 'team', '16', '00:00', '00:00', { allDay: true, end: '2026-10-17T00:00' }),
  event('5', 'Planning', 'work', '19', '14:00', '16:00', { roomId: 'aula' }),
];
const DAYS = dayList(viewRange('week', '2026-10-14')).concat(dayList(viewRange('week', '2026-10-21')));

/**
 * Basic
 * The days that have events, each with its events in order: all-day first, then by start. Today is badged, earlier days are dimmed.
 */
@Component({
  selector: 'ox-demo-scheduler-agenda-basic',
  imports: [OxSchedulerAgenda],
  template: `<ox-scheduler-agenda [days]="days" [events]="events" [calendars]="calendars" [resources]="rooms" today="2026-10-14" style="height: 26rem" />`,
})
export class SchedulerAgendaBasicDemo {
  readonly days = DAYS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly rooms = ROOMS;
}

/**
 * Links
 * With `eventHref` every row is a real link; without an address it is a button. The click comes out as `onEventClick`.
 */
@Component({
  selector: 'ox-demo-scheduler-agenda-links',
  imports: [OxSchedulerAgenda],
  template: `
    <ox-scheduler-agenda [days]="days" [events]="events" [calendars]="calendars" today="2026-10-14" [eventHref]="href" [openId]="opened()" (onEventClick)="open($event.originalEvent, $event.event.id)" style="height: 22rem" />
    <p>Open: {{ opened() ?? 'none' }}</p>
  `,
})
export class SchedulerAgendaLinksDemo {
  readonly days = DAYS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly opened = signal<string | null>('2');
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
  open(click: Event, id: string): void {
    click.preventDefault();
    this.opened.set(id);
  }
}

/**
 * Template
 * `oxSchedulerEvent` draws what is inside each row; the row stays a link or a button.
 */
@Component({
  selector: 'ox-demo-scheduler-agenda-template',
  imports: [OxSchedulerAgenda, OxSchedulerEvent],
  template: `
    <ox-scheduler-agenda [days]="days" [events]="events" [calendars]="calendars" today="2026-10-14" [eventHref]="href" style="height: 22rem">
      <ng-template oxSchedulerEvent let-view>
        <span [style.color]="view.hue">●</span>
        <span><strong>{{ view.title }}</strong> <small>{{ view.time ?? 'all day' }}</small></span>
      </ng-template>
    </ox-scheduler-agenda>
  `,
})
export class SchedulerAgendaTemplateDemo {
  readonly days = DAYS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
}
