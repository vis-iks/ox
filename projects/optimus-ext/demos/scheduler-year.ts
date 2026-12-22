import { Component } from '@angular/core';
import type { SchedulerEvent } from 'optimus-ext/scheduler';
import { OxSchedulerYear } from 'optimus-ext/scheduler-year';

const event = (id: string, day: string, from: string, to: string): SchedulerEvent => ({
  id,
  title: id,
  icon: null,
  calendarId: 'work',
  start: `${day}T${from}`,
  end: `${day}T${to}`,
  allDay: false,
  roomId: null,
  location: null,
});
/** A few events a week, more on Mondays, so the tints differ. */
const EVENTS: readonly SchedulerEvent[] = Array.from({ length: 150 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 0, 1 + ((i * 7) % 365)));
  const day = date.toISOString().slice(0, 10);
  return event(`e${i}`, day, `${String(8 + (i % 8)).padStart(2, '0')}:00`, `${String(9 + (i % 8)).padStart(2, '0')}:00`);
});

/**
 * Basic
 * Twelve small months; each day is tinted by how many events touch it, and read out with the count. The arrow keys walk the days.
 */
@Component({
  selector: 'ox-demo-scheduler-year-basic',
  imports: [OxSchedulerYear],
  template: `<ox-scheduler-year date="2026-10-12" today="2026-10-14" [events]="events" style="height: 28rem" />`,
})
export class SchedulerYearBasicDemo {
  readonly events = EVENTS;
}

/**
 * Links
 * `dayHref` and `monthHref` make days and month names real links; the click is reported with its address, so an app can route it.
 */
@Component({
  selector: 'ox-demo-scheduler-year-links',
  imports: [OxSchedulerYear],
  template: `
    <ox-scheduler-year date="2026-10-12" today="2026-10-14" [events]="events" [dayHref]="dayHref" [monthHref]="monthHref" (onDayClick)="go($event.originalEvent, $event.date)" (onMonthClick)="go($event.originalEvent, $event.date)" style="height: 24rem" />
    <p>Went to: {{ went ?? 'nowhere yet' }}</p>
  `,
})
export class SchedulerYearLinksDemo {
  readonly events = EVENTS;
  went: string | null = null;
  readonly dayHref = (day: string): string => `#/days/${day}`;
  readonly monthHref = (month: string): string => `#/months/${month.slice(0, 7)}`;
  go(click: Event, date: string): void {
    click.preventDefault();
    this.went = date;
  }
}
