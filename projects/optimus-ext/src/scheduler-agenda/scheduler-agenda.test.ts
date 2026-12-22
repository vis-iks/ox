import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSchedulerEvent, type SchedulerCalendar, type SchedulerEvent, type SchedulerEventClick } from 'optimus-ext/scheduler';
import { OxSchedulerAgenda } from './scheduler-agenda';
import { agendaGroups } from './scheduler-agenda-model';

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
const DAYS = ['2026-10-11', '2026-10-12', '2026-10-13', '2026-10-14'];
const EVENTS: readonly SchedulerEvent[] = [
  event('late', '12', '15:00', '16:00', { roomId: 'r1', attendees: [1, 2, 3] }),
  event('early', '12', '09:00', '09:30', { location: 'Café' }),
  event('all', '12', '00:00', '00:00', { allDay: true, end: '2026-10-13T00:00' }),
  event('next', '14', '10:00', '11:00'),
];

describe('agenda model', () => {
  it('leaves out days without events and orders the rest all-day first', () => {
    const groups = agendaGroups(DAYS, EVENTS, '2026-10-12');
    expect(groups.map((g) => g.day)).toEqual(['2026-10-12', '2026-10-14']);
    expect(groups[0].events.map((e) => e.id)).toEqual(['all', 'early', 'late']);
    expect(groups[0].today).toBe(true);
    expect(agendaGroups(DAYS, EVENTS, '2026-10-13')[0].past).toBe(true);
  });
});

@Component({
  imports: [OxSchedulerAgenda, OxSchedulerEvent],
  template: `
    <ox-scheduler-agenda [days]="days" [events]="events" [calendars]="calendars" today="2026-10-12" [eventHref]="href" (onEventClick)="clicks.push($event)">
      <ng-template oxSchedulerEvent let-view><i class="mine">{{ view.title }}</i></ng-template>
    </ox-scheduler-agenda>
  `,
})
class Slotted {
  readonly days = DAYS;
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly href = (e: SchedulerEvent): string | null => (e.id === 'next' ? '/next' : null);
  readonly clicks: SchedulerEventClick[] = [];
}

describe('OxSchedulerAgenda', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxSchedulerAgenda);
    for (const [name, value] of Object.entries({ days: DAYS, events: EVENTS, calendars: CALENDARS, resources: [{ id: 'r1', name: 'Aula', icon: 'x' }], today: '2026-10-12', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('is a named list of days with their events, today badged and the past dimmed', () => {
    const { host } = render({ today: '2026-10-14', pt: { host: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('[role="list"]')?.getAttribute('aria-label')).toBe('Agenda');
    expect(host.querySelectorAll('section')).toHaveLength(2);
    expect(host.querySelector('.ox-scheduler-agenda-past')).not.toBeNull();
    expect(host.querySelector('h2 .ox-scheduler-agenda-today')?.textContent).toBe('Today');
    expect([...host.querySelectorAll('h2')].at(-1)?.textContent).toContain('Wednesday, October 14, 2026');
  });

  it('shows time, icon, title, the resource or location, and the guests', () => {
    const { host } = render();
    const rows = [...host.querySelectorAll('.ox-scheduler-agenda-row')];
    expect(rows.map((row) => row.querySelector('.ox-scheduler-agenda-title')?.textContent)).toEqual(['Event all', 'Event early', 'Event late', 'Event next']);
    expect(rows[0].querySelector('.ox-scheduler-agenda-time-text')?.textContent).toBe('All day');
    expect(rows[1].querySelector('.ox-scheduler-agenda-time-text')?.textContent).toBe('09:00–09:30');
    expect(rows[1].querySelector('.ox-scheduler-agenda-where')?.textContent).toBe('Café');
    expect(rows[2].querySelector('.ox-scheduler-agenda-where')?.textContent).toBe('Aula');
    expect(rows[2].querySelector('.ox-scheduler-agenda-people')?.textContent).toBe('3 people');
    expect(rows[1].querySelector('.ox-scheduler-agenda-people')).toBeNull();
    expect(rows[1].querySelector('.pi-briefcase')).not.toBeNull();
  });

  it('says so when nothing is planned', () => {
    expect(render({ events: [] }).host.querySelector('.ox-scheduler-agenda-empty')?.textContent).toBe('Nothing in these days.');
  });

  it('links an event that has an address and reports every click for the app to route', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.detectChanges();
    const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.ox-scheduler-agenda-row')];
    const link = rows.find((row) => row.getAttribute('href'));
    expect(link?.getAttribute('href')).toBe('/next');
    link?.addEventListener('click', (e) => e.preventDefault());
    link?.click();
    expect(fixture.componentInstance.clicks[0]).toMatchObject({ href: '/next' });
    const button = rows.find((row) => row.getAttribute('role') === 'button');
    button?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.clicks[1].event.id).toBe('all');
  });

  it('draws your template inside the row and keeps the link', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['Event all', 'Event early', 'Event late', 'Event next']);
    expect(host.querySelector('.ox-scheduler-agenda-title')).toBeNull();
    expect(host.querySelector('a[href="/next"] .mine')).not.toBeNull();
  });

  it('takes its words from the translation', () => {
    const { host } = render({ today: '2026-10-14' });
    TestBed.inject(Optimus).setTranslation({ oxSchedulerToday: 'Vandaag', aria: { oxSchedulerAgendaLabel: 'Agenda NL' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-scheduler-agenda-today')?.textContent).toBe('Vandaag');
    expect(host.querySelector('[role="list"]')?.getAttribute('aria-label')).toBe('Agenda NL');
  });
});
