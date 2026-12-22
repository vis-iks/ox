import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type EventChange, type EventMove, OxSchedulerEvent, OxSchedulerResource, type SchedulerCalendar, type SchedulerEvent, type SchedulerResource, type SlotPick } from 'optimus-ext/scheduler';
import { OxSchedulerTimeline } from './scheduler-timeline';
import { dragPull, pullChange, timelineKeyChange, timelineRows } from './scheduler-timeline-model';
import { timelineAxis } from 'optimus-ext/scheduler';

const CALENDARS: readonly SchedulerCalendar[] = [{ id: 'work', hue: 'blue', icon: 'pi pi-briefcase' }];
const ROOMS: readonly SchedulerResource[] = [
  { id: 'aula', name: 'Aula', icon: 'pi pi-building', capacity: 12 },
  { id: 'cellar', name: 'Cellar', icon: 'pi pi-building', meta: 'Basement' },
];
const RANGE = { from: '2026-10-12', to: '2026-10-13' };
const event = (id: string, roomId: string, from: string, to: string, extra: Partial<SchedulerEvent> = {}): SchedulerEvent => ({
  id,
  title: `Event ${id}`,
  icon: null,
  calendarId: 'work',
  start: `2026-10-12T${from}`,
  end: `2026-10-12T${to}`,
  allDay: false,
  roomId,
  location: null,
  ...extra,
});
const EVENTS: readonly SchedulerEvent[] = [
  event('a', 'aula', '09:00', '11:00', { resizable: 'both' }),
  event('b', 'aula', '10:00', '12:00'),
  event('c', 'cellar', '13:00', '14:00', { readOnly: true, pattern: 'hatched', warn: true }),
];

describe('timeline model', () => {
  it('stacks overlapping bookings into lanes and grows the row', () => {
    const rows = timelineRows(EVENTS, { axis: timelineAxis('day', RANGE), resources: ROOMS, hourPx: 96, movable: true });
    expect(rows.map((r) => r.height)).toEqual([2 * 30 + 8, 30 + 8]);
    expect(rows[0].bars.map((b) => [b.event.id, b.top])).toEqual([['a', 4], ['b', 34]]);
    expect(rows[0].bars[0]).toMatchObject({ x: 9, width: 2, withIcon: true, withTime: true, editable: true, grips: 'both' });
    expect(rows[1].bars[0]).toMatchObject({ editable: false, grips: null });
  });

  it('draws the pieces of a link on the rows it crosses', () => {
    const rows = timelineRows([], { axis: timelineAxis('day', RANGE), resources: ROOMS, hourPx: 96, movable: false, links: [{ id: 'l', fromId: 'aula', toId: 'cellar', at: '2026-10-12T10:00' }] });
    expect(rows.map((r) => r.links.map((l) => [l.fromMiddle, l.toMiddle]))).toEqual([[[true, false]], [[false, true]]]);
  });

  it('pulls: a move stays in its day, an edge never passes the other', () => {
    const a = EVENTS[0];
    expect(pullChange(a, 'move', 60, 15)).toEqual({ start: '2026-10-12T10:00', end: '2026-10-12T12:00' });
    expect(pullChange(a, 'move', -24 * 60, 15).start).toBe('2026-10-12T00:00');
    expect(pullChange(a, 'end', -600, 15).end).toBe('2026-10-12T09:15');
    expect(pullChange(a, 'start', 600, 15).start).toBe('2026-10-12T10:45');
    expect(dragPull(a, 'move', 96, 96, 15)).toEqual({ start: '2026-10-12T10:00', end: '2026-10-12T12:00' });
  });

  it('turns Alt and an arrow into a change only where the bar may', () => {
    const a = EVENTS[0];
    expect(timelineKeyChange(a, 'ArrowRight', false, 15)?.start).toBe('2026-10-12T09:15');
    expect(timelineKeyChange(a, 'ArrowRight', true, 15)?.end).toBe('2026-10-12T11:15');
    expect(timelineKeyChange(EVENTS[1], 'ArrowRight', true, 15)).toBeNull();
    expect(timelineKeyChange({ ...a, movable: false }, 'ArrowRight', false, 15)).toBeNull();
    expect(timelineKeyChange(a, 'ArrowUp', false, 15)).toBeNull();
  });
});

@Component({
  imports: [OxSchedulerTimeline, OxSchedulerEvent, OxSchedulerResource],
  template: `
    <ox-scheduler-timeline [range]="range" [resources]="rooms" [events]="events()" [calendars]="calendars" today="2026-10-12" [now]="600">
      <ng-template oxSchedulerEvent let-view><b class="mine">{{ view.title }}|{{ view.part }}</b></ng-template>
      <ng-template oxSchedulerResource let-view><u class="room">{{ view.name }}:{{ view.meta }}</u></ng-template>
    </ox-scheduler-timeline>
  `,
})
class Slotted {
  readonly range = RANGE;
  readonly rooms = ROOMS;
  readonly events = signal(EVENTS);
  readonly calendars = CALENDARS;
}

describe('OxSchedulerTimeline', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxSchedulerTimeline);
    for (const [name, value] of Object.entries({ range: RANGE, resources: ROOMS, events: EVENTS, calendars: CALENDARS, today: '2026-10-12', now: 600, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const bars = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('.ox-scheduler-timeline-bar')];
    const bar = (id: string): HTMLElement => bars().find((b) => b.textContent?.includes(`Event ${id}`))!;
    return { fixture, host, bars, bar };
  }
  const pointer = (type: string, init: PointerEventInit): PointerEvent => new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });

  it('draws a row per resource with its name, capacity or meta, and the bars in lanes', () => {
    const { host, bars } = render({ pt: { host: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect([...host.querySelectorAll('.ox-scheduler-timeline-resource-name')].map((e) => e.textContent)).toEqual(['Aula', 'Cellar']);
    expect([...host.querySelectorAll('.ox-scheduler-timeline-resource-meta')].map((e) => e.textContent)).toEqual(['Capacity 12', 'Basement']);
    expect(host.querySelector('.ox-scheduler-timeline-corner')?.textContent).toBe('Resources');
    expect(bars()).toHaveLength(3);
    expect(host.querySelectorAll('.ox-scheduler-timeline-now')).toHaveLength(2);
    expect(host.querySelector('.ox-scheduler-timeline-bar-hatched')).not.toBeNull();
    expect(host.querySelector('.ox-scheduler-timeline-bar-warn')).not.toBeNull();
  });

  it('shows a notice without resources and the label and texts from the translation', () => {
    const { host } = render({ resources: [], resourcesLabel: 'Rooms' });
    expect(host.querySelector('.ox-scheduler-timeline-empty')?.textContent).toBe('No resources shown.');
    expect(host.querySelector('.ox-scheduler-timeline-corner')?.textContent).toBe('Rooms');
    TestBed.inject(Optimus).setTranslation({ oxSchedulerNoResources: 'Geen ruimtes' } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-scheduler-timeline-empty')?.textContent).toBe('Geen ruimtes');
  });

  it('is a link with an address and a button without, and reports clicks for the app to route', () => {
    const { fixture, bar } = render({ eventHref: (e: SchedulerEvent) => (e.id === 'a' ? '/e/a' : null) });
    expect(bar('a').getAttribute('href')).toBe('/e/a');
    expect(bar('b').getAttribute('role')).toBe('button');
    const clicks: string[] = [];
    fixture.componentInstance.onEventClick.subscribe((c) => clicks.push(`${c.event.id}:${c.href}`));
    bar('a').addEventListener('click', (e) => e.preventDefault());
    bar('a').click();
    bar('b').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(clicks).toEqual(['a:/e/a', 'b:null']);
  });

  it('asks for a booking on the resource at the half hour under a click on empty space', () => {
    const { fixture, host } = render({ hourRem: 6 });
    const picks: SlotPick[] = [];
    fixture.componentInstance.onSlotPick.subscribe((p) => picks.push(p));
    const track = host.querySelectorAll<HTMLElement>('.ox-scheduler-timeline-track')[1];
    const rect = track.getBoundingClientRect();
    track.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: rect.left + 96 * 5.2 }));
    expect(picks).toEqual([{ date: '2026-10-12', time: '05:00', roomId: 'cellar', minute: 312 }]);
  });

  it('drags a bar in time, reports the way, stays drawn there and goes back on revert()', () => {
    const { fixture, host, bar } = render({ movable: true, hourRem: 6, eventHref: () => '/x' });
    const drags: (EventChange | null)[] = [];
    const moves: EventMove[] = [];
    fixture.componentInstance.onDrag.subscribe((d) => drags.push(d));
    fixture.componentInstance.onMove.subscribe((m) => moves.push(m));
    const hourPx = parseFloat(getComputedStyle(document.documentElement).fontSize) * 6;
    bar('a').dispatchEvent(pointer('pointerdown', { clientX: 300, clientY: 50 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 300 + hourPx, clientY: 50 }));
    fixture.detectChanges();
    expect(bar('a').className).toContain('ox-scheduler-timeline-bar-dragging');
    window.dispatchEvent(pointer('pointerup', { clientX: 300 + hourPx, clientY: 50 }));
    fixture.detectChanges();
    expect(moves[0]).toMatchObject({ id: 'a', start: '2026-10-12T10:00', end: '2026-10-12T12:00', roomId: 'aula' });
    expect(drags.at(-1)).toBeNull();
    expect(drags[0]).toMatchObject({ id: 'a' });
    expect(bar('a').style.left).toContain('calc(var(--ox-hour) * 10 ');
    moves[0].revert();
    fixture.detectChanges();
    expect(bar('a').style.left).toContain('calc(var(--ox-hour) * 9 ');
    expect(host.querySelectorAll('.ox-scheduler-timeline-bar-dragging')).toHaveLength(0);
  });

  it('pulls an edge, ignores a read-only bar, and does not open a bar that was just pulled', () => {
    const { fixture, bar } = render({ movable: true, hourRem: 6, eventHref: () => '/x' });
    const moves: EventMove[] = [];
    const clicks: string[] = [];
    fixture.componentInstance.onMove.subscribe((m) => moves.push(m));
    fixture.componentInstance.onEventClick.subscribe((c) => clicks.push(c.event.id));
    const hourPx = parseFloat(getComputedStyle(document.documentElement).fontSize) * 6;
    const grip = bar('a').querySelector('.ox-scheduler-timeline-grip-end')!;
    grip.dispatchEvent(pointer('pointerdown', { clientX: 300, clientY: 50 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 300 + hourPx / 2, clientY: 50 }));
    window.dispatchEvent(pointer('pointerup', { clientX: 300 + hourPx / 2, clientY: 50 }));
    expect(moves[0]).toMatchObject({ start: '2026-10-12T09:00', end: '2026-10-12T11:30' });
    bar('a').addEventListener('click', (e) => e.preventDefault());
    bar('a').click();
    expect(clicks).toEqual([]);
    bar('c').dispatchEvent(pointer('pointerdown', { clientX: 300, clientY: 50 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 500, clientY: 50 }));
    window.dispatchEvent(pointer('pointerup', { clientX: 500, clientY: 50 }));
    expect(moves).toHaveLength(1);
  });

  it('moves a focused bar with Alt and the arrows', () => {
    const { fixture, bar } = render({ movable: true, eventHref: () => '/x' });
    const moves: EventMove[] = [];
    fixture.componentInstance.onMove.subscribe((m) => moves.push(m));
    const press = (key: string, extra: KeyboardEventInit = {}): KeyboardEvent => {
      const e = new KeyboardEvent('keydown', { key, altKey: true, bubbles: true, cancelable: true, ...extra });
      bar('a').dispatchEvent(e);
      return e;
    };
    expect(press('ArrowRight').defaultPrevented).toBe(true);
    expect(moves[0]).toMatchObject({ start: '2026-10-12T09:15', end: '2026-10-12T11:15' });
    fixture.detectChanges();
    press('ArrowRight', { shiftKey: true });
    expect(moves[1].end).toBe('2026-10-12T11:30');
  });

  it('draws the playhead and moves it from the axis, and a week has linked day heads', () => {
    const { fixture, host } = render({ playhead: '2026-10-12T10:30' });
    const picks: SlotPick[] = [];
    fixture.componentInstance.onSlotPick.subscribe((p) => picks.push(p));
    expect(host.querySelectorAll('.ox-scheduler-timeline-playhead')).toHaveLength(2);
    host.querySelector('.ox-scheduler-timeline-hours')!.dispatchEvent(pointer('pointerdown', { clientX: host.querySelector('.ox-scheduler-timeline-hours')!.getBoundingClientRect().left + 96 * 3.5 }));
    window.dispatchEvent(pointer('pointerup', {}));
    expect(picks[0]).toMatchObject({ roomId: null, time: '03:30' });

    fixture.componentRef.setInput('span', 'week');
    fixture.componentRef.setInput('range', { from: '2026-10-12', to: '2026-10-14' });
    fixture.componentRef.setInput('dayHref', (day: string) => `/day/${day}`);
    fixture.detectChanges();
    const heads = [...host.querySelectorAll('a.ox-scheduler-timeline-day')];
    expect(heads.map((h) => h.getAttribute('href'))).toEqual(['/day/2026-10-12', '/day/2026-10-13']);
    expect(host.querySelector('.ox-scheduler-timeline-day-today')?.textContent).toContain('Mon');
  });

  it('asks for a zoom with Ctrl and the wheel and leaves a plain wheel to scroll', () => {
    const { fixture, host } = render();
    const zooms: number[] = [];
    fixture.componentInstance.onZoom.subscribe((z) => zooms.push(z));
    const body = host.querySelector('.ox-scheduler-timeline-body')!;
    const plain = new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true });
    body.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    body.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true }));
    expect(zooms).toEqual([1]);
  });

  it('draws templates in the bars and the resource cells without losing the link', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toContain('Event a|timeline');
    expect(host.querySelector('.room')?.textContent).toBe('Aula:Capacity 12');
    expect(host.querySelector('.ox-scheduler-timeline-bar-title')).toBeNull();
    expect(host.querySelector('.ox-scheduler-timeline-resource-name')).toBeNull();
  });
});
