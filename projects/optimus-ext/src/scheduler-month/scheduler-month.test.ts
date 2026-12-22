import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSchedulerEvent, OxSchedulerIcon, type SchedulerCalendar, type SchedulerDayClick, type SchedulerEvent, type SchedulerEventClick } from 'optimus-ext/scheduler';
import { OxSchedulerMonth } from './scheduler-month';
import { monthCells } from './scheduler-month-model';

const CALENDARS: readonly SchedulerCalendar[] = [{ id: 'work', hue: 'blue', icon: 'pi pi-briefcase' }];
const event = (id: string, day: string, from: string, to: string, extra: Partial<SchedulerEvent> = {}): SchedulerEvent => ({
  id,
  title: `Event ${id}`,
  icon: null,
  calendarId: 'work',
  start: `2026-10-${day}T${from}`,
  end: `2026-10-${day}T${to}`,
  allDay: false,
  roomId: null,
  location: null,
  ...extra,
});
const EVENTS: readonly SchedulerEvent[] = [
  event('a', '12', '10:00', '11:00'),
  event('b', '12', '09:00', '09:30'),
  event('c', '12', '00:00', '00:00', { allDay: true, end: '2026-10-13T00:00' }),
  event('d', '12', '12:00', '13:00'),
  event('e', '12', '14:00', '15:00'),
];

describe('month model', () => {
  const days = ['2026-10-11', '2026-10-12'];

  it('lists a day in reading order, all-day first, and counts the rest', () => {
    const cell = monthCells(days, '2026-10-15', EVENTS, '2026-10-12')[1];
    expect(cell.shown.map((e) => e.id)).toEqual(['c', 'b', 'a']);
    expect(cell.more).toBe(2);
    expect(cell.today).toBe(true);
  });

  it('mutes days outside the month and shows a multi-day event on each day', () => {
    const cells = monthCells(['2026-09-30', '2026-10-01'], '2026-10-15', [event('x', '01', '00:00', '00:00', { allDay: true, start: '2026-09-30T00:00', end: '2026-10-02T00:00' })], '2026-10-12');
    expect(cells.map((c) => [c.inMonth, c.shown.length])).toEqual([[false, 1], [true, 1]]);
  });
});

@Component({
  imports: [OxSchedulerMonth, OxSchedulerEvent, OxSchedulerIcon],
  template: `
    <ox-scheduler-month month="2026-10-12" [events]="events" [calendars]="calendars" today="2026-10-12" [eventHref]="href" [dayHref]="dayHref" (onEventClick)="clicks.push($event)" (onDayClick)="dayClicks.push($event)" (onDayPick)="picked.set($event)">
      <ng-template oxSchedulerEvent let-view><b class="mine">{{ view.title }}|{{ view.show.time }}|{{ view.time }}</b></ng-template>
      <ng-template oxSchedulerIcon let-name><s>{{ name }}</s></ng-template>
    </ox-scheduler-month>
  `,
})
class Slotted {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly href = (e: SchedulerEvent): string | null => (e.id === 'a' ? `/open/${e.id}` : null);
  readonly dayHref = (day: string): string | null => `/day/${day}`;
  readonly clicks: SchedulerEventClick[] = [];
  readonly dayClicks: SchedulerDayClick[] = [];
  readonly picked = signal<string | null>(null);
}

describe('OxSchedulerMonth', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxSchedulerMonth);
    for (const [name, value] of Object.entries({ month: '2026-10-12', events: EVENTS, calendars: CALENDARS, today: '2026-10-12', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('draws six weeks, the weekdays, and a day number that is today', () => {
    const { host } = render({ pt: { host: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelectorAll('.ox-scheduler-month-cell')).toHaveLength(42);
    expect([...host.querySelectorAll('.ox-scheduler-month-weekday')].map((e) => e.textContent)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(host.querySelector('.ox-scheduler-month-cell-today')?.textContent).toContain('12');
    expect(host.querySelectorAll('.ox-scheduler-month-cell-outside').length).toBeGreaterThan(0);
  });

  it('lists three events and the rest as "+N more", all-day first, with its time and icon', () => {
    const { host } = render();
    const cell = host.querySelector('.ox-scheduler-month-cell-today') as HTMLElement;
    const events = [...cell.querySelectorAll('.ox-scheduler-month-event')];
    expect(events.map((e) => e.querySelector('.ox-scheduler-month-title')?.textContent)).toEqual(['Event c', 'Event b', 'Event a']);
    expect(events[0].classList.contains('ox-scheduler-event')).toBe(true);
    expect(events[1].querySelector('.ox-scheduler-month-time')?.textContent).toBe('09:00');
    expect(events[1].querySelector('.pi-briefcase')).not.toBeNull();
    expect(cell.querySelector('.ox-scheduler-month-more')?.textContent).toBe('+2 more');
  });

  it('is a link only where it has an address, and a button elsewhere that Enter presses', () => {
    const { fixture, host } = render({ eventHref: (e: SchedulerEvent) => (e.id === 'a' ? '/open/a' : null) });
    const events = [...host.querySelectorAll<HTMLElement>('.ox-scheduler-month-event')];
    const link = events.find((e) => e.textContent?.includes('Event a'));
    const button = events.find((e) => e.textContent?.includes('Event b'));
    expect(link?.getAttribute('href')).toBe('/open/a');
    expect(link?.getAttribute('role')).toBeNull();
    expect(button?.getAttribute('role')).toBe('button');
    expect(button?.getAttribute('tabindex')).toBe('0');
    const clicks: SchedulerEventClick[] = [];
    fixture.componentInstance.onEventClick.subscribe((c) => clicks.push(c));
    button?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(clicks.map((c) => c.event.id)).toEqual(['b']);
  });

  it('reports clicks so an app can route them, and a click on empty space asks for a new event', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const link = [...host.querySelectorAll<HTMLElement>('.ox-scheduler-month-event')].find((e) => e.getAttribute('href'));
    link?.addEventListener('click', (e) => e.preventDefault());
    link?.click();
    expect(fixture.componentInstance.clicks[0].href).toBe('/open/a');
    const number = host.querySelector<HTMLElement>('.ox-scheduler-month-number');
    number?.addEventListener('click', (e) => e.preventDefault());
    number?.click();
    expect(fixture.componentInstance.dayClicks[0]).toMatchObject({ date: '2026-09-28', href: '/day/2026-09-28' });
    host.querySelectorAll<HTMLElement>('.ox-scheduler-month-cell')[10].click();
    expect(fixture.componentInstance.picked()).toBe('2026-10-08');
    // The number's own click does not also pick the day.
    fixture.componentInstance.picked.set(null);
    number?.click();
    expect(fixture.componentInstance.picked()).toBeNull();
  });

  it('draws the event and icon templates you give it inside the same link or button', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const mine = [...host.querySelectorAll('.mine')].map((e) => e.textContent);
    expect(mine).toContain('Event b|true|09:00');
    expect(mine).toContain('Event c|false|');
    expect(host.querySelector('.ox-scheduler-month-title')).toBeNull();
    expect(host.querySelector('.mine')?.closest('a')?.className).toContain('ox-scheduler-month-event');
    expect(host.querySelector('.ox-scheduler-month-cell-today .ox-scheduler-month-more')).not.toBeNull();
  });

  it('takes its words from the translation', () => {
    const { host } = render();
    TestBed.inject(Optimus).setTranslation({ oxSchedulerMore: '+{count} meer' } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-scheduler-month-more')?.textContent).toBe('+2 meer');
  });
});
