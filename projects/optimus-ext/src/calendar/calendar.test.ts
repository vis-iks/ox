import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxSchedulerEvent, type SchedulerEvent, type SchedulerEventClick } from 'optimus-ext/scheduler';
import { OX_CALENDAR_IMPORTS, OxCalendar } from './calendar';
import { busyDays, calendarMarkedRange, calendarRange, calendarStep, calendarTitle, eventsOnScreen, type CalendarPlace, type NamedCalendar } from './calendar-model';

const CALENDARS: readonly NamedCalendar[] = [
  { id: 'work', name: 'Work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'home', name: 'Home', hue: 'green', icon: 'pi pi-home' },
  { id: 'feed', hue: 'gray', icon: 'pi pi-rss' },
];
const event = (id: string, calendarId: string, start: string, end: string, allDay = false): SchedulerEvent => ({ id, title: `Event ${id}`, icon: null, calendarId, start, end, allDay, roomId: null, location: null });
const EVENTS = [
  event('a', 'work', '2026-10-12T09:00', '2026-10-12T10:00'),
  event('b', 'home', '2026-10-14T00:00', '2026-10-16T00:00', true),
  event('c', 'work', '2026-10-30T09:00', '2026-10-30T10:00'),
];

describe('calendar model', () => {
  it('counts a view of its own by its days, a known one by its name', () => {
    expect(calendarRange('three', '2026-10-14', { days: 3 })).toEqual({ from: '2026-10-14', to: '2026-10-17' });
    expect(calendarStep('three', '2026-10-14', -1, { days: 3 })).toBe('2026-10-11');
    expect(calendarRange('week', '2026-10-14')).toEqual({ from: '2026-10-12', to: '2026-10-19' });
    expect(calendarStep('timeline', '2026-10-14', 1, { span: 'week' })).toBe('2026-10-21');
  });

  it('says the period, and marks only the month itself in the month view', () => {
    const title = (view: string): string => calendarTitle(view, '2026-10-14', calendarRange(view, '2026-10-14'), 'en');
    expect(title('month')).toBe('October 2026');
    expect(title('year')).toBe('2026');
    expect(title('day')).toContain('14');
    expect(calendarMarkedRange('month', '2026-10-14', calendarRange('month', '2026-10-14'))).toEqual({ from: '2026-10-01', to: '2026-11-01' });
  });

  it('ends an event that stops at midnight on the day before', () => {
    expect([...busyDays(EVENTS)]).toEqual(['2026-10-12', '2026-10-14', '2026-10-15', '2026-10-30']);
  });

  it('keeps the events in range of the calendars that are on', () => {
    const week = calendarRange('week', '2026-10-14');
    expect(eventsOnScreen(EVENTS, week, []).map((item) => item.id)).toEqual(['a', 'b']);
    expect(eventsOnScreen(EVENTS, week, ['home']).map((item) => item.id)).toEqual(['a']);
  });
});

@Component({
  imports: [OX_CALENDAR_IMPORTS, OxSchedulerEvent],
  template: `
    <ox-calendar [events]="events" [calendars]="calendars" today="2026-10-14" [now]="600" [(view)]="view" [(date)]="date" [(hiddenCalendars)]="hidden" (onNavigate)="places.push($event)" (onEventClick)="clicks.push($event)" style="width: 80rem; height: 40rem">
      <ng-template oxSchedulerEvent let-item><b class="mine">{{ item.title }}</b></ng-template>
      <ng-template oxCalendarView="three" label="3 days" [days]="3" let-state><p class="three">{{ state.days.join(' ') }}</p></ng-template>
      <button oxCalendarActions type="button" class="new">New</button>
      <p oxCalendarSide class="zone">Amsterdam</p>
    </ox-calendar>
  `,
})
class Host {
  readonly events = EVENTS;
  readonly calendars = CALENDARS;
  readonly view = signal('week');
  readonly date = signal('2026-10-14');
  readonly hidden = signal<readonly string[]>([]);
  readonly places: CalendarPlace[] = [];
  readonly clicks: SchedulerEventClick[] = [];
}

describe('OxCalendar', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const click = async (element: Element | null | undefined, init: MouseEventInit = {}): Promise<MouseEvent> => {
      const mouse = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
      element!.dispatchEvent(mouse);
      await fixture.whenStable();
      return mouse;
    };
    const calendar = fixture.debugElement.children[0].componentInstance as OxCalendar;
    return { fixture, host: fixture.componentInstance, root, click, calendar, titles: () => [...root.querySelectorAll('.ox-calendar-view .mine')].map((element) => element.textContent) };
  };

  it('draws the week with your own event template, and your parts in their places', async () => {
    const { root, titles } = await setup();
    expect(root.querySelector('ox-scheduler-time-grid')).not.toBeNull();
    expect(new Set(titles())).toEqual(new Set(['Event a', 'Event b']));
    expect(root.querySelector('.ox-calendar-actions .new')).not.toBeNull();
    expect(root.querySelector('.ox-calendar-side .zone')).not.toBeNull();
  });

  it('goes back, forward and to today, and reports each place once', async () => {
    const { host, root, click } = await setup();
    await click(root.querySelector('[aria-label="Next"]'));
    expect(host.date()).toBe('2026-10-21');
    await click([...root.querySelectorAll('.ox-calendar-bar button')].find((button) => button.textContent?.trim() === 'Today'));
    expect(host.places).toEqual([
      { view: 'week', date: '2026-10-21', range: { from: '2026-10-19', to: '2026-10-26' } },
      { view: 'week', date: '2026-10-14', range: { from: '2026-10-12', to: '2026-10-19' } },
    ]);
  });

  it('switches views, your own included', async () => {
    const { host, root, click } = await setup();
    const switches = [...root.querySelectorAll('.ox-calendar-views p-togglebutton')];
    expect(switches.map((button) => button.textContent?.trim())).toEqual(['Day', 'Week', 'Month', 'Agenda', '3 days']);
    await click(switches[4]);
    expect(host.view()).toBe('three');
    expect(root.querySelector('.three')?.textContent).toBe('2026-10-14 2026-10-15 2026-10-16');
  });

  it('opens a day from its number in the month, but leaves a new tab to the browser', async () => {
    const { host, root, click, fixture } = await setup();
    host.view.set('month');
    await fixture.whenStable();
    const number = (): Element | undefined => [...root.querySelectorAll('.ox-scheduler-month-number')].find((element) => element.getAttribute('href') === '#2026-10-20');
    root.addEventListener('click', (mouse) => mouse.preventDefault(), { once: true });
    await click(number(), { ctrlKey: true });
    expect(host.view()).toBe('month');
    const plain = await click(number());
    expect(plain.defaultPrevented).toBe(true);
    expect([host.view(), host.date()]).toEqual(['day', '2026-10-20']);
  });

  it('lists the named calendars and turns one off, in the small month too', async () => {
    const { fixture, host, root, titles } = await setup();
    expect([...root.querySelectorAll('.ox-calendar-item-name')].map((name) => name.textContent)).toEqual(['Work', 'Home']);
    root.querySelectorAll<HTMLInputElement>('.ox-calendar-item input')[1].click();
    await fixture.whenStable();
    expect(host.hidden()).toEqual(['home']);
    expect(titles()).toEqual(['Event a']);
    expect(root.querySelector('[data-day="2026-10-14"] .ox-mini-month-dot')).toBeNull();
  });

  it('turns the switch into a select and drops the side where it is narrow', async () => {
    const { root } = await setup();
    const shown = (selector: string): boolean => getComputedStyle(root.querySelector(selector)!).display !== 'none';
    expect([shown('.ox-calendar-views'), shown('.ox-calendar-views-select'), shown('.ox-calendar-side')]).toEqual([true, false, true]);
    root.querySelector<HTMLElement>('ox-calendar')!.style.width = '24rem';
    expect([shown('.ox-calendar-views'), shown('.ox-calendar-views-select'), shown('.ox-calendar-side')]).toEqual([false, true, false]);
  });

  it('zooms within its levels', async () => {
    const { calendar } = await setup();
    for (let i = 0; i < 9; i++) calendar.zoomBy(1);
    expect(calendar.zoom()).toBe(4);
  });
});
