import { Component, computed, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type SchedulerCalendar, type SchedulerEvent, dayList, hueOf, meetingWhen, overlapsDay, shiftDate, shortDay, viewRange, weekdayShort } from 'optimus-ext/scheduler';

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
 * The model without a view: a week's days, each day's events and their times, drawn as an agenda. `viewRange`, `dayList`, `overlapsDay`, `meetingWhen` and `hueOf` are pure functions.
 */
@Component({
  selector: 'ox-demo-scheduler-model',
  imports: [Button],
  template: `
    <header>
      <h3>{{ week() }}</h3>
      <p-button icon="pi pi-chevron-left" severity="secondary" [text]="true" [rounded]="true" ariaLabel="Previous week" (onClick)="date.set(step(-1))" />
      <p-button icon="pi pi-chevron-right" severity="secondary" [text]="true" [rounded]="true" ariaLabel="Next week" (onClick)="date.set(step(1))" />
    </header>
    @for (day of days(); track day) {
      <section>
        <h4>{{ title(day) }}</h4>
        <ul>
          @for (event of on(day); track event.id) {
            <li [title]="when(event)">
              <span class="time">{{ event.allDay ? 'All day' : event.start.slice(11) }}</span>
              <span class="bar" [style.background]="hue(event)"></span>
              <span>{{ event.title }}</span>
              <span class="where">{{ event.location }}</span>
            </li>
          } @empty {
            <li class="none">Nothing planned</li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    header { display: flex; align-items: center; gap: 0.25rem; margin-bottom: 0.5rem; }
    h3 { flex: 1; margin: 0; font-size: 1.125rem; font-weight: 600; }
    section { display: grid; grid-template-columns: 8rem 1fr; align-items: start; gap: 0 1rem; padding: 0.75rem 0; border-top: 1px solid var(--p-content-border-color); }
    h4 { margin: 0; font-size: inherit; font-weight: 500; }
    ul { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: 3.5rem 4px auto 1fr; gap: 0.75rem; }
    .time, .where, .none { color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; }
    .none { display: block; }
    .bar { border-radius: 2px; }
    @media (max-width: 40rem) { section { grid-template-columns: 1fr; row-gap: 0.375rem; } }
  `,
})
export class SchedulerModelDemo {
  readonly date = signal('2026-10-12');
  readonly days = computed(() => dayList(viewRange('workweek', this.date())));
  readonly week = computed(() => new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', timeZone: 'UTC' }).formatRange(new Date(`${this.days()[0]}T00:00Z`), new Date(`${this.days().at(-1)}T00:00Z`)));
  readonly step = (direction: 1 | -1): string => shiftDate('week', this.date(), direction);
  readonly title = (day: string): string => `${weekdayShort(day, 'en')} ${shortDay(day, 'en')}`;
  readonly on = (day: string): readonly SchedulerEvent[] => EVENTS.filter((event) => overlapsDay(event.start, event.end, day));
  readonly hue = (event: SchedulerEvent): string => hueOf(CALENDARS, event.calendarId);
  readonly when = (event: SchedulerEvent): string => meetingWhen(event, 'en');
}
