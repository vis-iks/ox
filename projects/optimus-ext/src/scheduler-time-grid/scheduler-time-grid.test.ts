import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type EventMove, OxSchedulerEvent, OxSchedulerResource, type SchedulerCalendar, type SchedulerEvent, type SlotPick } from 'optimus-ext/scheduler';
import { OxSchedulerTimeGrid } from './scheduler-time-grid';
import { dragChange, gridColumns, keyChange, openingMinute, placeColumn, slotTime } from './scheduler-time-grid-model';

const CALENDARS: readonly SchedulerCalendar[] = [{ id: 'work', hue: 'blue', icon: 'pi pi-briefcase' }];
const event = (id: string, from: string, to: string, extra: Partial<SchedulerEvent> = {}): SchedulerEvent => ({
  id,
  title: `Event ${id}`,
  icon: null,
  calendarId: 'work',
  start: `2026-10-12T${from}`,
  end: `2026-10-12T${to}`,
  allDay: false,
  roomId: null,
  location: null,
  ...extra,
});
const DAYS = ['2026-10-12', '2026-10-13', '2026-10-14'];
const EVENTS: readonly SchedulerEvent[] = [
  event('a', '09:00', '10:00', { location: 'Aula' }),
  event('b', '09:30', '10:30'),
  event('c', '13:00', '13:05'),
  event('trip', '00:00', '00:00', { allDay: true, end: '2026-10-14T00:00' }),
  event('ro', '15:00', '16:00', { readOnly: true }),
];

describe('time grid model', () => {
  it('puts overlapping events side by side and sizes them by how tall they are drawn', () => {
    const blocks = placeColumn(EVENTS, '2026-10-12', null, 48);
    expect(blocks.map((b) => b.event.id)).toEqual(['a', 'b', 'c', 'ro']);
    expect(blocks.slice(0, 2).map((b) => [b.lane, b.lanes])).toEqual([[0, 2], [1, 2]]);
    const small = blocks.find((b) => b.event.id === 'c');
    expect(small).toMatchObject({ tiny: true, compact: true, tall: false, length: 20 / 60 });
    expect(blocks[0]).toMatchObject({ tall: false, compact: false });
  });

  it('keeps a backdrop behind the rest and moves its label below the events over its top', () => {
    const backdrop = event('office', '08:00', '17:00', { background: true });
    const blocks = placeColumn([backdrop, event('x', '08:00', '09:00')], '2026-10-12', null, 48);
    expect(blocks[0].event.id).toBe('office');
    expect(blocks[0]).toMatchObject({ background: true, lanes: 1 });
    expect(blocks[0].inset).toBe(46);
  });

  it('keeps only what is booked on a resource', () => {
    expect(placeColumn([event('r', '09:00', '10:00', { roomId: 'aula' }), event('q', '09:00', '10:00')], '2026-10-12', 'aula', 48).map((b) => b.event.id)).toEqual(['r']);
  });

  it('picks columns, the half hour under a pointer and where the grid opens', () => {
    expect(gridColumns(DAYS, null).map((c) => c.key)).toEqual(DAYS);
    expect(gridColumns(DAYS, ['x', 'y']).map((c) => [c.key, c.day])).toEqual([['x', '2026-10-12'], ['y', '2026-10-12']]);
    expect(slotTime(100, 48)).toBe('02:00');
    expect(slotTime(-5, 48)).toBe('00:00');
    expect(openingMinute(DAYS, '2026-10-12', 8 * 60)).toBe(450);
    expect(openingMinute(DAYS, '2026-10-12', 10 * 60)).toBe(510);
    expect(openingMinute(DAYS, '2026-10-12', 15 * 60)).toBe(15 * 60 - 90);
    expect(openingMinute(DAYS, '2026-10-20', 15 * 60)).toBe(450);
  });

  it('turns a drag into a change: quarter hours, days, resources, resize', () => {
    const a = EVENTS[0];
    expect(dragChange(a, 'move', 50, 48, 0, undefined)).toMatchObject({ start: '2026-10-12T10:00', end: '2026-10-12T11:00' });
    expect(dragChange(a, 'move', 0, 48, 2, undefined)).toMatchObject({ start: '2026-10-14T09:00' });
    expect(dragChange(a, 'move', 0, 48, 3, 'aula')).toMatchObject({ start: '2026-10-12T09:00', roomId: 'aula' });
    expect(dragChange(a, 'resize', 24, 48, 0, undefined)).toMatchObject({ start: '2026-10-12T09:00', end: '2026-10-12T10:30' });
  });

  it('turns Alt and an arrow into a change', () => {
    const a = EVENTS[0];
    const none = (): undefined => undefined;
    expect(keyChange(a, 'ArrowDown', false, none)).toMatchObject({ start: '2026-10-12T09:15' });
    expect(keyChange(a, 'ArrowRight', false, none)).toMatchObject({ start: '2026-10-13T09:00' });
    expect(keyChange(a, 'ArrowDown', true, none)).toMatchObject({ start: '2026-10-12T09:00', end: '2026-10-12T10:15' });
    expect(keyChange(a, 'ArrowRight', true, none)).toBeNull();
    expect(keyChange(a, 'ArrowRight', false, () => 'aula')).toMatchObject({ roomId: 'aula', start: '2026-10-12T09:00' });
    expect(keyChange(a, 'x', false, none)).toBeNull();
  });
});

@Component({
  imports: [OxSchedulerTimeGrid, OxSchedulerEvent, OxSchedulerResource],
  template: `
    <ox-scheduler-time-grid [days]="days" [events]="events()" [calendars]="calendars" [resources]="resources()" today="2026-10-12" [now]="600" [eventHref]="href" (onMove)="moves.push($event)" (onSlotPick)="picks.push($event)">
      <ng-template oxSchedulerEvent let-view><b class="mine">{{ view.title }}|{{ view.part }}|{{ view.show.time }}</b></ng-template>
      <ng-template oxSchedulerResource let-view><u class="room">{{ view.name }}:{{ view.meta }}</u></ng-template>
    </ox-scheduler-time-grid>
  `,
})
class Slotted {
  readonly days = DAYS;
  readonly events = signal(EVENTS);
  readonly calendars = CALENDARS;
  readonly resources = signal<{ id: string; name: string; icon: string; capacity: number }[] | null>(null);
  readonly href = (e: SchedulerEvent): string => `/e/${e.id}`;
  readonly moves: EventMove[] = [];
  readonly picks: SlotPick[] = [];
}

describe('OxSchedulerTimeGrid', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxSchedulerTimeGrid);
    for (const [name, value] of Object.entries({ days: DAYS, events: EVENTS, calendars: CALENDARS, today: '2026-10-12', now: 600, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, events: (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('.ox-scheduler-time-grid-event')] };
  }

  const pointer = (type: string, init: PointerEventInit): PointerEvent => new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });

  it('draws a head per day with today marked, the all-day chip, the blocks and the now-line', () => {
    const { host } = render({ pt: { host: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect([...host.querySelectorAll('.ox-scheduler-time-grid-weekday')].map((e) => e.textContent)).toEqual(['Mon', 'Tue', 'Wed']);
    expect(host.querySelector('.ox-scheduler-time-grid-day-head-today')?.textContent).toContain('12');
    expect(host.querySelector('.ox-scheduler-time-grid-all-day-label')?.textContent).toBe('All day');
    expect(host.querySelectorAll('.ox-scheduler-time-grid-chip')).toHaveLength(2);
    expect(host.querySelectorAll('.ox-scheduler-time-grid-column')).toHaveLength(3);
    expect(host.querySelectorAll('.ox-scheduler-time-grid-now')).toHaveLength(1);
    expect((host.querySelector('.ox-scheduler-time-grid-now') as HTMLElement).style.top).toContain('calc(var(--ox-hour) * 10)');
    expect(host.querySelectorAll('.ox-scheduler-time-grid-hour')).toHaveLength(23);
  });

  it('shows title, icon and time in a block, the place when tall, and shares the column', () => {
    const { events } = render({ hourRem: 6 });
    const [a, b] = events();
    expect(a.querySelector('.ox-scheduler-time-grid-event-text')?.textContent).toBe('Event a');
    expect(a.querySelector('.ox-scheduler-time-grid-event-time')?.textContent).toBe('09:00–10:00');
    expect(a.querySelector('.pi-briefcase')).not.toBeNull();
    expect(a.querySelector('.ox-scheduler-time-grid-event-where')?.textContent).toBe('Aula');
    expect(a.style.left).toBe('calc(0% + 2px)');
    expect(b.style.left).toBe('calc(50% + 2px)');
    expect(b.style.width).toBe('calc(50% - 4px)');
  });

  it('gives an event too short for it the title alone', () => {
    const { events } = render({ hourRem: 3 });
    const tiny = events().find((e) => e.textContent?.includes('Event c'));
    expect(tiny?.className).toContain('ox-scheduler-time-grid-event-tiny');
    expect(tiny?.querySelector('.ox-scheduler-time-grid-event-time')).toBeNull();
    expect(tiny?.querySelector('.ox-scheduler-time-grid-resize')).toBeNull();
  });

  it('is a link with an address and a button without, and reports a click for the app to route', () => {
    const { fixture, host, events } = render({ eventHref: (e: SchedulerEvent) => (e.id === 'a' ? '/e/a' : null) });
    const a = events().find((e) => e.textContent?.includes('Event a'))!;
    const b = events().find((e) => e.textContent?.includes('Event b'))!;
    expect(a.getAttribute('href')).toBe('/e/a');
    expect(b.getAttribute('role')).toBe('button');
    const clicks: string[] = [];
    fixture.componentInstance.onEventClick.subscribe((c) => clicks.push(`${c.event.id}:${c.href}`));
    a.addEventListener('click', (e) => e.preventDefault());
    a.click();
    b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(clicks).toEqual(['a:/e/a', 'b:null']);
    expect(host.querySelector('.ox-scheduler-time-grid-chip')?.getAttribute('role')).toBe('button');
  });

  it('asks for a new event at the half hour under a click on empty space, not on an event', () => {
    const { fixture, host } = render({ hourRem: 3 });
    const picks: SlotPick[] = [];
    fixture.componentInstance.onSlotPick.subscribe((p) => picks.push(p));
    const column = host.querySelectorAll<HTMLElement>('.ox-scheduler-time-grid-column')[1];
    const top = column.getBoundingClientRect().top;
    column.dispatchEvent(new MouseEvent('click', { bubbles: true, clientY: top + 48 * 2.6 }));
    expect(picks).toEqual([{ date: '2026-10-13', time: '02:30', roomId: null }]);
    host.querySelector<HTMLElement>('.ox-scheduler-time-grid-event')?.click();
    expect(picks).toHaveLength(1);
  });

  it('drags an event to another time and day, stays drawn there, and goes back on revert()', () => {
    const { fixture, events } = render({ eventHref: () => '/x' });
    const moves: EventMove[] = [];
    fixture.componentInstance.onMove.subscribe((m) => moves.push(m));
    const a = events().find((e) => e.textContent?.includes('Event a'))!;
    const column = a.parentElement!.getBoundingClientRect();
    a.dispatchEvent(pointer('pointerdown', { clientX: column.left + 10, clientY: 500 }));
    window.dispatchEvent(pointer('pointermove', { clientX: column.left + 10 + column.width, clientY: 500 + 48 }));
    fixture.detectChanges();
    expect(events().find((e) => e.textContent?.includes('Event a'))?.className).toContain('ox-scheduler-time-grid-event-dragging');
    window.dispatchEvent(pointer('pointerup', { clientX: column.left + 10 + column.width, clientY: 548 }));
    fixture.detectChanges();
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ id: 'a', start: '2026-10-13T10:00', end: '2026-10-13T11:00' });
    // Drawn in the next day's column until the page shows it there.
    const columns = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.ox-scheduler-time-grid-column')];
    expect(columns[1].textContent).toContain('Event a');
    expect(columns[0].textContent).not.toContain('Event a');
    moves[0].revert();
    fixture.detectChanges();
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('.ox-scheduler-time-grid-column')][0].textContent).toContain('Event a');
  });

  it('does not open an event that was just dragged, and a press without movement is a click', () => {
    const { fixture, events } = render({ eventHref: () => '/x' });
    const clicks: string[] = [];
    fixture.componentInstance.onEventClick.subscribe((c) => clicks.push(c.event.id));
    const a = events().find((e) => e.textContent?.includes('Event a'))!;
    a.addEventListener('click', (e) => e.preventDefault());
    a.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 100 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 10, clientY: 148 }));
    window.dispatchEvent(pointer('pointerup', { clientX: 10, clientY: 148 }));
    a.click();
    expect(clicks).toEqual([]);
    a.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 100 }));
    window.dispatchEvent(pointer('pointerup', { clientX: 10, clientY: 101 }));
    a.click();
    expect(clicks).toEqual(['a']);
  });

  it('resizes from the bottom edge, and a read-only event has no edge and does not move', () => {
    const { fixture, events } = render({ eventHref: () => '/x' });
    const moves: EventMove[] = [];
    fixture.componentInstance.onMove.subscribe((m) => moves.push(m));
    const a = events().find((e) => e.textContent?.includes('Event a'))!;
    a.querySelector('.ox-scheduler-time-grid-resize')?.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 100 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 10, clientY: 124 }));
    window.dispatchEvent(pointer('pointerup', { clientX: 10, clientY: 124 }));
    expect(moves[0]).toMatchObject({ id: 'a', start: '2026-10-12T09:00', end: '2026-10-12T10:30' });
    const ro = events().find((e) => e.textContent?.includes('Event ro'))!;
    expect(ro.querySelector('.ox-scheduler-time-grid-resize')).toBeNull();
    ro.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 100 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 10, clientY: 200 }));
    window.dispatchEvent(pointer('pointerup', { clientX: 10, clientY: 200 }));
    expect(moves).toHaveLength(1);
  });

  it('moves a focused event with Alt and the arrows only when keyboardMove is on', () => {
    const { fixture, events } = render({ eventHref: () => '/x' });
    const moves: EventMove[] = [];
    fixture.componentInstance.onMove.subscribe((m) => moves.push(m));
    const press = (key: string, extra: KeyboardEventInit = {}): KeyboardEvent => {
      const e = new KeyboardEvent('keydown', { key, altKey: true, bubbles: true, cancelable: true, ...extra });
      events().find((el) => el.textContent?.includes('Event a'))?.dispatchEvent(e);
      return e;
    };
    expect(press('ArrowDown').defaultPrevented).toBe(false);
    expect(moves).toHaveLength(0);
    fixture.componentRef.setInput('keyboardMove', true);
    fixture.detectChanges();
    expect(press('ArrowDown').defaultPrevented).toBe(true);
    expect(moves[0]).toMatchObject({ start: '2026-10-12T09:15', end: '2026-10-12T10:15' });
    fixture.detectChanges();
    press('ArrowRight');
    fixture.detectChanges();
    expect(moves[1]).toMatchObject({ start: '2026-10-13T09:15' });
    press('ArrowDown', { shiftKey: true });
    expect(moves[2].end).toBe('2026-10-13T10:30');
    moves[2].revert();
  });

  it('asks for a zoom with Ctrl and the wheel, and leaves a plain wheel to scroll', () => {
    const { fixture, host } = render();
    const zooms: number[] = [];
    fixture.componentInstance.onZoom.subscribe((z) => zooms.push(z));
    const scroll = host.querySelector('.ox-scheduler-time-grid-scroll') as HTMLElement;
    const plain = new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true });
    scroll.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    const zoom = new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true });
    scroll.dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(true);
    scroll.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, ctrlKey: true, bubbles: true, cancelable: true }));
    expect(zooms).toEqual([1, -1]);
  });

  it('draws a template in the block, the chip and the resource head without losing the link', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const mine = [...host.querySelectorAll('.mine')].map((e) => e.textContent);
    expect(mine).toContain('Event trip|time-grid-all-day|false');
    expect(mine).toContain('Event a|time-grid|true');
    expect(host.querySelector('.ox-scheduler-time-grid-event-text')).toBeNull();
    expect(host.querySelector('a[href="/e/a"] .mine')).not.toBeNull();
    fixture.componentInstance.resources.set([{ id: 'aula', name: 'Aula', icon: 'pi pi-building', capacity: 12 }]);
    fixture.detectChanges();
    expect(host.querySelector('.ox-scheduler-time-grid-resource-head')).not.toBeNull();
    expect(host.querySelector('.room')?.textContent).toBe('Aula:Capacity 12');
  });

  it('is the resources view with a column per resource on the first day', () => {
    const fixture = TestBed.createComponent(Slotted);
    fixture.componentInstance.resources.set([{ id: 'aula', name: 'Aula', icon: 'pi pi-building', capacity: 12 }]);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.ox-scheduler-time-grid-column')).toHaveLength(1);
    expect(host.querySelector('.ox-scheduler-time-grid-all-day')).toBeNull();
    expect(host.querySelector('.ox-scheduler-time-grid-weekday')).toBeNull();
  });

  it('takes its words from the translation', () => {
    const { host } = render();
    TestBed.inject(Optimus).setTranslation({ oxSchedulerAllDay: 'Hele dag' } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-scheduler-time-grid-all-day-label')?.textContent).toBe('Hele dag');
  });
});
