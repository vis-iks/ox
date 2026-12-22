import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OX_CALENDAR_IMPORTS, type NamedCalendar } from 'optimus-ext/calendar';
import { OxSchedulerEvent, type EventMove, type SchedulerEvent, type SchedulerResource, type SlotPick } from 'optimus-ext/scheduler';
import { OxSchedulerYear } from 'optimus-ext/scheduler-year';

const CALENDARS: readonly NamedCalendar[] = [
  { id: 'work', name: 'Work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'team', name: 'Team', hue: 'violet', icon: 'pi pi-users' },
  { id: 'home', name: 'Home', hue: 'green', icon: 'pi pi-home' },
];
const ROOMS: readonly SchedulerResource[] = [
  { id: 'r1', name: 'Harbour', icon: 'pi pi-building', capacity: 8 },
  { id: 'r2', name: 'Garden', icon: 'pi pi-building', capacity: 4 },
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
  event('1', 'Standup', 'team', '12', '09:00', '09:30', { roomId: 'r2' }),
  event('2', 'Design review', 'work', '12', '10:00', '11:30', { roomId: 'r1' }),
  event('3', 'Planning', 'work', '13', '13:00', '15:00', { roomId: 'r1' }),
  event('4', 'Offsite', 'team', '15', '00:00', '00:00', { allDay: true, end: '2026-10-17T00:00' }),
  event('5', 'Interview', 'work', '14', '11:00', '12:00', { roomId: 'r1' }),
  event('6', 'Lunch with Ana', 'home', '14', '12:30', '13:30', { location: 'Canteen' }),
  event('7', 'Dentist', 'home', '20', '08:30', '09:15'),
];

/**
 * Basic
 * Events in, a whole calendar out: drag an event or its lower edge, click an empty half hour, turn a calendar off, go to another week or view. `onMove` reports a drop; keep it by changing `events`.
 */
@Component({
  selector: 'ox-demo-calendar-basic',
  imports: [OX_CALENDAR_IMPORTS, Button],
  template: `
    <ox-calendar [events]="events()" [calendars]="calendars" [(date)]="date" [(view)]="view" today="2026-10-14" [now]="620" [openId]="open()" (onEventClick)="open.set($event.event.id)" (onSlotPick)="add($event)" (onMove)="move($event)" style="height: 40rem">
      <p-button oxCalendarActions size="small" icon="pi pi-plus" label="New" (onClick)="add({ date: date(), time: '12:00' })" />
    </ox-calendar>
  `,
})
export class CalendarBasicDemo {
  readonly calendars = CALENDARS;
  readonly events = signal(EVENTS);
  readonly date = signal('2026-10-14');
  readonly view = signal('week');
  readonly open = signal<string | null>(null);

  add(slot: SlotPick): void {
    const hour = Number(slot.time.slice(0, 2));
    const end = hour === 23 ? '23:59' : `${String(hour + 1).padStart(2, '0')}${slot.time.slice(2)}`;
    this.events.update((events) => [...events, { id: `new-${events.length}`, title: 'New event', icon: null, calendarId: 'work', start: `${slot.date}T${slot.time}`, end: `${slot.date}T${end}`, allDay: false, roomId: slot.roomId ?? null, location: null }]);
  }

  move(change: EventMove): void {
    this.events.update((events) => events.map((item) => (item.id === change.id ? { ...item, start: change.start, end: change.end, roomId: change.roomId } : item)));
  }
}

/**
 * More views
 * `rooms` gives each room a column. `oxCalendarView` adds any view, here the year and one of three days, and only then is that view in your bundle. A template with the name of a built-in view replaces it.
 */
@Component({
  selector: 'ox-demo-calendar-views',
  imports: [OX_CALENDAR_IMPORTS, OxSchedulerYear],
  template: `
    <ox-calendar #calendar [events]="events" [calendars]="calendars" [resources]="rooms" [views]="['day', 'rooms', 'week', 'month']" view="rooms" date="2026-10-12" today="2026-10-14" style="height: 40rem">
      <ng-template oxCalendarView="year" let-state>
        <ox-scheduler-year [date]="state.date" [events]="state.events" [today]="state.today" [locale]="state.locale" [dayHref]="dayHref" (onDayClick)="calendar.jump($event, 'day')" />
      </ng-template>
      <ng-template oxCalendarView="three" label="3 days" [days]="3" let-state>
        <ul>
          @for (item of state.events; track item.id) {
            <li>{{ item.start.slice(0, 10) }} {{ item.title }}</li>
          } @empty {
            <li>Nothing in these three days.</li>
          }
        </ul>
      </ng-template>
    </ox-calendar>
  `,
})
export class CalendarViewsDemo {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly rooms = ROOMS;
  readonly dayHref = (day: string): string => `#${day}`;
}

/**
 * Template
 * `oxSchedulerEvent` draws the inside of an event in every view; `oxCalendarSide` puts your own content under the small month. Leave the side column or the bar out with `[side]="false"` and `[bar]="false"`.
 */
@Component({
  selector: 'ox-demo-calendar-template',
  imports: [OX_CALENDAR_IMPORTS, OxSchedulerEvent],
  template: `
    <ox-calendar [events]="events" [calendars]="calendars" view="month" date="2026-10-14" today="2026-10-14" [zoom]="3" style="height: 40rem">
      <ng-template oxSchedulerEvent let-event><strong>{{ event.title }}</strong></ng-template>
      <p oxCalendarSide>Times are in Amsterdam.</p>
    </ox-calendar>
  `,
})
export class CalendarTemplateDemo {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
}
