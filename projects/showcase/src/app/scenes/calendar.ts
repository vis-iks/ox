import { Component, signal } from '@angular/core';
import { OX_CALENDAR_IMPORTS, type NamedCalendar } from 'optimus-ext/calendar';
import type { EventMove, SchedulerEvent } from 'optimus-ext/scheduler';

const event = (id: string, title: string, calendarId: string, day: number, from: string, to: string, extra: Partial<SchedulerEvent> = {}): SchedulerEvent => ({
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

@Component({
  selector: 'sc-scene-calendar',
  imports: [OX_CALENDAR_IMPORTS],
  template: `
    <ox-calendar
      style="height: 40rem"
      [events]="events()"
      [calendars]="calendars"
      [(date)]="date"
      [(view)]="view"
      today="2026-10-14"
      [now]="620"
      [openId]="open()"
      (onEventClick)="open.set($event.event.id)"
      (onMove)="move($event)"
    />
  `,
})
export class CalendarScene {
  readonly date = signal('2026-10-14');
  readonly view = signal('week');
  readonly open = signal<string | null>(null);
  readonly calendars: readonly NamedCalendar[] = [
    { id: 'sailing', name: 'Sailings', hue: 'blue', icon: 'pi pi-compass' },
    { id: 'crew', name: 'Crew', hue: 'violet', icon: 'pi pi-users' },
    { id: 'yard', name: 'Shipyard', hue: 'orange', icon: 'pi pi-wrench' },
  ];
  readonly events = signal<readonly SchedulerEvent[]>([
    event('1', 'Vlieland', 'sailing', 12, '09:15', '10:45'),
    event('2', 'Safety briefing', 'crew', 12, '11:30', '12:30', { location: 'Mess room' }),
    event('3', 'Terschelling', 'sailing', 13, '09:40', '11:40'),
    event('4', 'Battery fitting', 'yard', 13, '13:00', '15:30', { location: 'Dock 2' }),
    event('5', 'Vlieland', 'sailing', 14, '09:15', '10:45'),
    event('6', 'Fire drill', 'crew', 14, '11:30', '12:30'),
    event('7', 'Terschelling', 'sailing', 14, '13:20', '15:20'),
    event('8', 'Grutto in dry dock', 'yard', 15, '00:00', '00:00', { allDay: true, end: '2026-10-18T00:00' }),
    event('9', 'Vlieland', 'sailing', 15, '09:15', '10:45'),
    event('10', 'Roster for November', 'crew', 15, '14:00', '15:00'),
    event('11', 'Vlieland', 'sailing', 16, '09:15', '10:45'),
    event('12', 'Paint survey', 'yard', 16, '11:00', '13:00', { location: 'Dock 1' }),
    event('13', 'Vlieland, extra sailing', 'sailing', 17, '10:00', '11:30'),
  ]);

  move(change: EventMove): void {
    this.events.update((events) => events.map((item) => (item.id === change.id ? { ...item, start: change.start, end: change.end } : item)));
  }
}
