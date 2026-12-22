import { Component, computed, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type SchedulerCalendar, type SchedulerEvent, dayList, hueOf, longDay, meetingWhen, overlapsDay, shiftDate, viewRange } from 'optimus-ext/scheduler';

const CALENDARS: readonly SchedulerCalendar[] = [
  { id: 'work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'home', hue: 'green', icon: 'pi pi-home' },
];
const EVENTS: readonly SchedulerEvent[] = [
  { id: 'a', title: 'Standup', icon: null, calendarId: 'work', start: '2026-10-12T09:00', end: '2026-10-12T09:15', allDay: false, roomId: null, location: null },
  { id: 'b', title: 'Design review', icon: null, calendarId: 'work', start: '2026-10-13T10:00', end: '2026-10-13T11:30', allDay: false, roomId: null, location: 'Aula' },
  { id: 'c', title: 'Dentist', icon: null, calendarId: 'home', start: '2026-10-15T00:00', end: '2026-10-16T00:00', allDay: true, roomId: null, location: null },
];

/**
 * Your own view
 * The model without a view: a week's days, each day's events and the moment they say, drawn as a plain list. `viewRange`, `dayList`, `overlapsDay`, `meetingWhen` and `hueOf` are pure functions.
 */
@Component({
  selector: 'ox-demo-scheduler-model',
  imports: [Button],
  template: `
    <p-button label="Previous week" severity="secondary" size="small" (onClick)="date.set(step(-1))" />
    <p-button label="Next week" severity="secondary" size="small" (onClick)="date.set(step(1))" />
    @for (day of days(); track day) {
      <h4>{{ title(day) }}</h4>
      @for (event of on(day); track event.id) {
        <div [style.border-left]="'3px solid ' + hue(event)" style="padding-left: 0.5rem">{{ event.title }} — {{ when(event) }}</div>
      }
    }
  `,
})
export class SchedulerModelDemo {
  readonly date = signal('2026-10-12');
  readonly days = computed(() => dayList(viewRange('workweek', this.date())));
  readonly step = (direction: 1 | -1): string => shiftDate('week', this.date(), direction);
  readonly title = (day: string): string => longDay(day, 'en');
  readonly on = (day: string): readonly SchedulerEvent[] => EVENTS.filter((event) => overlapsDay(event.start, event.end, day));
  readonly hue = (event: SchedulerEvent): string => hueOf(CALENDARS, event.calendarId);
  readonly when = (event: SchedulerEvent): string => meetingWhen(event, 'en');
}
