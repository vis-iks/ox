import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import type { SchedulerEvent } from 'optimus-ext/scheduler';
import { OxSchedulerYear } from './scheduler-year';
import { eventsPerDay, yearKeyTarget, yearMonths } from './scheduler-year-model';

const event = (id: string, start: string, end: string, allDay = false): SchedulerEvent => ({ id, title: id, icon: null, calendarId: 'c', start, end, allDay, roomId: null, location: null });
const EVENTS: readonly SchedulerEvent[] = [
  event('a', '2026-10-12T09:00', '2026-10-12T10:00'),
  event('b', '2026-10-12T11:00', '2026-10-12T12:00'),
  event('trip', '2026-10-13T00:00', '2026-10-16T00:00', true),
];

describe('year model', () => {
  it('counts an event on every day it touches, an all-day end being the day after', () => {
    const counts = eventsPerDay(EVENTS);
    expect(counts.get('2026-10-12')).toBe(2);
    expect([13, 14, 15].map((d) => counts.get(`2026-10-${d}`))).toEqual([1, 1, 1]);
    expect(counts.get('2026-10-16')).toBeUndefined();
  });

  it('lays out twelve months of six weeks, marking the days of the neighbours and the busy level', () => {
    const months = yearMonths('2026-10-12', EVENTS, '2026-10-12');
    expect(months).toHaveLength(12);
    expect(months.every((m) => m.days.length === 42)).toBe(true);
    const october = months[9];
    expect(october.key).toBe('2026-10');
    expect(october.days.find((d) => d.day === '2026-10-12')).toMatchObject({ count: 2, level: 2, today: true, outside: false });
    expect(october.days[0].outside).toBe(true);
  });

  it('walks days and weeks, and to the ends of the week', () => {
    expect(yearKeyTarget('2026-10-14', 'ArrowRight')).toBe('2026-10-15');
    expect(yearKeyTarget('2026-10-14', 'ArrowUp')).toBe('2026-10-07');
    expect(yearKeyTarget('2026-10-14', 'Home')).toBe('2026-10-12');
    expect(yearKeyTarget('2026-10-14', 'End')).toBe('2026-10-18');
    expect(yearKeyTarget('2026-10-14', 'a')).toBeNull();
  });
});

describe('OxSchedulerYear', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxSchedulerYear);
    for (const [name, value] of Object.entries({ date: '2026-10-12', today: '2026-10-12', events: EVENTS, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('draws twelve named months and tints the busy days, saying how many events in words', () => {
    const { host } = render({ pt: { host: { 'data-x': 'y' } }, dayHref: (day: string) => `/day/${day}` });
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelectorAll('section')).toHaveLength(12);
    expect(host.querySelector('section[data-month="2026-10"]')?.getAttribute('aria-label')).toBe('October');
    const day = host.querySelector<HTMLElement>('[data-day="2026-10-12"]');
    expect(day?.className).toContain('ox-scheduler-year-level-2');
    expect(day?.className).toContain('ox-scheduler-year-day-today');
    expect(day?.getAttribute('aria-label')).toBe('Monday, October 12, 2026, 2 events');
    expect(day?.getAttribute('aria-current')).toBe('date');
    expect(host.querySelector('[data-day="2026-10-20"]')?.getAttribute('aria-label')).toContain('no events');
    expect(host.querySelector('[data-day="2026-10-13"]')?.getAttribute('aria-label')).toContain('1 event');
  });

  it('has one tab stop and moves it with the arrow keys, stopping at the year edge', async () => {
    const { host } = render({ dayHref: (day: string) => `/day/${day}` });
    const stops = (): string[] => [...host.querySelectorAll<HTMLElement>('a[data-day][tabindex="0"]')].map((a) => a.dataset['day'] ?? '');
    expect(stops()).toEqual(['2026-10-12']);
    const press = (key: string): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      host.querySelector('[data-day="2026-10-12"]')?.dispatchEvent(event);
      return event;
    };
    expect(press('ArrowDown').defaultPrevented).toBe(true);
    await Promise.resolve();
    TestBed.tick();
    expect(stops()).toEqual(['2026-10-19']);
    expect(document.activeElement).toBe(host.querySelector('[data-day="2026-10-19"]'));
  });

  it('reports day and month clicks with their address, and without addresses the days are plain text', () => {
    const { fixture, host } = render({ dayHref: (day: string) => `/day/${day}`, monthHref: (month: string) => `/month/${month}` });
    const days: string[] = [];
    const months: string[] = [];
    fixture.componentInstance.onDayClick.subscribe((c) => days.push(`${c.date} ${c.href}`));
    fixture.componentInstance.onMonthClick.subscribe((c) => months.push(`${c.date} ${c.href}`));
    for (const element of host.querySelectorAll<HTMLElement>('[data-day="2026-10-12"], a.ox-scheduler-year-name')) element.addEventListener('click', (e) => e.preventDefault());
    host.querySelector<HTMLElement>('[data-day="2026-10-12"]')?.click();
    host.querySelector<HTMLElement>('section[data-month="2026-03"] a')?.click();
    expect(days).toEqual(['2026-10-12 /day/2026-10-12']);
    expect(months).toEqual(['2026-03-01 /month/2026-03-01']);
    const plain = render().host;
    expect(plain.querySelector('a')).toBeNull();
    expect(plain.querySelector('.ox-scheduler-year-day-today')?.textContent).toBe('12');
  });

  it('takes its words from the translation', () => {
    const { host } = render({ dayHref: (day: string) => `/day/${day}` });
    TestBed.inject(Optimus).setTranslation({ aria: { oxSchedulerYearMany: '{count} afspraken' } } as never);
    TestBed.tick();
    expect(host.querySelector('[data-day="2026-10-12"]')?.getAttribute('aria-label')).toContain('2 afspraken');
  });
});
