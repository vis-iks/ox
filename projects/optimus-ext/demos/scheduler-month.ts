import { Component, signal } from '@angular/core';
import { OxSchedulerEvent, type SchedulerCalendar, type SchedulerEvent } from 'optimus-ext/scheduler';
import { OxSchedulerMonth } from 'optimus-ext/scheduler-month';

const CALENDARS: readonly SchedulerCalendar[] = [
  { id: 'work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'team', hue: 'violet', icon: 'pi pi-users' },
  { id: 'home', hue: 'green', icon: 'pi pi-home' },
];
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
  event('1', 'Standup', 'team', '12', '09:00', '09:15'),
  event('2', 'Design review', 'work', '12', '10:00', '11:30'),
  event('3', 'Lunch', 'home', '12', '12:30', '13:30'),
  event('4', 'Planning', 'work', '12', '14:00', '16:00'),
  event('5', 'Offsite', 'team', '14', '00:00', '00:00', { allDay: true, end: '2026-10-16T00:00' }),
  event('6', 'Dentist', 'home', '20', '08:30', '09:15'),
];

/**
 * Basic
 * Six weeks of day cells; each lists its first events and "+N more". A click on a cell's empty space reports the day through `onDayPick`.
 */
@Component({
  selector: 'ox-demo-scheduler-month-basic',
  imports: [OxSchedulerMonth],
  template: `
    <ox-scheduler-month month="2026-10-12" today="2026-10-14" [events]="events" [calendars]="calendars" (onDayPick)="picked.set($event)" style="height: 32rem" />
    <p>Picked: {{ picked() ?? 'nothing yet' }}</p>
  `,
})
export class SchedulerMonthBasicDemo {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly picked = signal<string | null>(null);
}

/**
 * Links
 * `eventHref` and `dayHref` give real addresses, so a link opens in a new tab like any other. The click is reported with the event: call `preventDefault()` to route it yourself.
 */
@Component({
  selector: 'ox-demo-scheduler-month-links',
  imports: [OxSchedulerMonth],
  template: `
    <ox-scheduler-month month="2026-10-12" today="2026-10-14" [events]="events" [calendars]="calendars" [eventHref]="href" [dayHref]="dayHref" [openId]="opened()" (onEventClick)="open($event.originalEvent, $event.event.id)" style="height: 32rem" />
    <p>Open: {{ opened() ?? 'none' }}</p>
  `,
})
export class SchedulerMonthLinksDemo {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly opened = signal<string | null>(null);
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
  readonly dayHref = (day: string): string => `#/days/${day}`;
  open(click: Event, id: string): void {
    click.preventDefault();
    this.opened.set(id);
  }
}

/**
 * Template
 * `oxSchedulerEvent` draws what is inside each event, with the words already resolved (`oxSchedulerIcon` does the same for every icon). The link, the keys and the colour stay with the view.
 */
@Component({
  selector: 'ox-demo-scheduler-month-template',
  imports: [OxSchedulerMonth, OxSchedulerEvent],
  template: `
    <ox-scheduler-month month="2026-10-12" today="2026-10-14" [events]="events" [calendars]="calendars" [eventHref]="href" style="height: 32rem">
      <ng-template oxSchedulerEvent let-view>
        <span [style.color]="view.hue">●</span> <strong>{{ view.title }}</strong> @if (view.time) { <small>{{ view.time }}</small> }
      </ng-template>
    </ox-scheduler-month>
  `,
})
export class SchedulerMonthTemplateDemo {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly href = (event: SchedulerEvent): string => `#/events/${event.id}`;
}
