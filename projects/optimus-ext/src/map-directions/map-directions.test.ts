import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { OxMapDirections } from './map-directions';
import {
  type DirectionsRequest,
  type DirectionsRoute,
  type DirectionsState,
  type DirectionsStep,
  type DirectionsStop,
  type TravelModeOption,
  addStop,
  canRequest,
  localDateTime,
  moveStop,
  removeStop,
  requestOf,
  swapEnds,
  travelTimeParts,
} from './map-directions-model';

const A: DirectionsStop = { id: 'a', name: 'Amsterdam', position: [4.9, 52.37] };
const B: DirectionsStop = { id: 'b', name: 'Utrecht', position: [5.12, 52.09] };
const C: DirectionsStop = { id: 'c', name: '', position: null };

describe('directions model', () => {
  it('adds before the destination, removes, moves and swaps', () => {
    const trip = addStop([A, B], 'x');
    expect(trip.map((s) => s.id)).toEqual(['a', 'x', 'b']);
    expect(addStop(trip, 'y', 3)).toBe(trip);
    expect(moveStop(trip, 1, 0).map((s) => s.id)).toEqual(['x', 'a', 'b']);
    expect(moveStop(trip, 0, 5)).toBe(trip);
    expect(removeStop(trip, 1).map((s) => s.id)).toEqual(['a', 'b']);
    expect(removeStop([A, B], 0)[0]).toMatchObject({ id: 'a', name: '', position: null });
    expect(swapEnds([A, C, B]).map((s) => s.id)).toEqual(['b', 'c', 'a']);
  });

  it('asks only for a complete trip, without the empty stops', () => {
    expect(canRequest([A, C])).toBe(false);
    const request = requestOf([A, C, B], 'car', null, true);
    expect(request?.stops.map((s) => s.id)).toEqual(['a', 'b']);
    expect(request?.arriveBy).toBe(false);
    expect(requestOf([A, C], 'car', null, false)).toBeNull();
  });

  it('rounds times to the minute and dates up to the step', () => {
    expect(travelTimeParts(0)).toEqual({ hours: 0, minutes: 0 });
    expect(travelTimeParts(20)).toEqual({ hours: 0, minutes: 1 });
    expect(travelTimeParts(3900)).toEqual({ hours: 1, minutes: 5 });
    expect(localDateTime(new Date(2026, 10, 7, 14, 31))).toBe('2026-11-07T14:35');
  });
});

const ROUTES: readonly DirectionsRoute[] = [
  {
    id: 'r1',
    duration: 2400,
    distance: 48000,
    summary: 'via A2',
    tag: 'Fastest',
    steps: [
      { id: 's1', instruction: 'Head south on Damrak', distance: 300, icon: 'pi pi-arrow-down' },
      { id: 's2', instruction: 'Take the A2', distance: 40000, position: [5, 52.2] },
    ],
  },
  { id: 'r2', duration: 3000, distance: 50000, summary: 'via A12' },
];

@Component({
  imports: [OxMapDirections],
  template: `
    <ox-map-directions [(stops)]="stops" [(mode)]="mode" [modes]="modes" [(selectedId)]="selected" [routes]="routes()" [state]="state()" (onRequest)="requests.push($event)" (onStepSelect)="steps.push($event)" />
  `,
})
class Host {
  readonly stops = signal<readonly DirectionsStop[]>([A, C]);
  readonly mode = signal('car');
  readonly modes: readonly TravelModeOption[] = [{ id: 'car', label: 'Car', note: '40 min' }, { id: 'bike', label: 'Bike' }];
  readonly selected = signal<string | null>(null);
  readonly routes = signal<readonly DirectionsRoute[]>([]);
  readonly state = signal<DirectionsState>('idle');
  readonly requests: DirectionsRequest[] = [];
  readonly steps: DirectionsStep[] = [];
}

describe('ox-map-directions', () => {
  it('asks once per question, shows the answer and its steps, and says empty and error in words', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(host.requests).toHaveLength(0);
    // Complete the trip: one request.
    host.stops.set([A, B]);
    await fixture.whenStable();
    await vi.waitFor(() => expect(host.requests).toHaveLength(1));
    expect(host.requests[0].mode).toBe('car');
    expect([...el.querySelectorAll('.ox-map-directions-mode-note')].map((own) => own.textContent?.trim())).toEqual(['40 min']);
    // Another mode: a new question.
    const bike = el.querySelector('button[aria-label="Bike"]') as HTMLElement;
    bike.click();
    await fixture.whenStable();
    expect(host.mode()).toBe('bike');
    await vi.waitFor(() => expect(host.requests).toHaveLength(2));
    expect(host.requests[1].mode).toBe('bike');
    // An answer.
    host.state.set('ready');
    host.routes.set(ROUTES);
    await fixture.whenStable();
    const routes = el.querySelectorAll('[data-route]');
    expect(routes).toHaveLength(2);
    expect(routes[0].textContent).toContain('40 min');
    expect(routes[0].getAttribute('aria-pressed')).toBe('false');
    (routes[1] as HTMLElement).click();
    await fixture.whenStable();
    expect(host.selected()).toBe('r2');
    (routes[0] as HTMLElement).click();
    await fixture.whenStable();
    expect(el.querySelectorAll('[data-step]')).toHaveLength(2);
    (el.querySelector('[data-step=s2]') as HTMLElement).click();
    expect(host.steps.map((s) => s.id)).toEqual(['s2']);
    // Words for the other states.
    host.state.set('empty');
    await fixture.whenStable();
    expect(el.textContent).toContain('No route found');
    host.state.set('error');
    await fixture.whenStable();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('could not be calculated');
    // A trip that is no longer complete has no routes, whatever the last answer was.
    host.state.set('ready');
    await fixture.whenStable();
    expect(el.querySelectorAll('[data-route]')).toHaveLength(2);
    host.stops.set([A, C]);
    await fixture.whenStable();
    expect(el.querySelectorAll('[data-route], [data-step]')).toHaveLength(0);
    // Swap the ends.
    const before = host.stops().map((s) => s.id);
    (el.querySelector('ox-stop-list button[aria-label="Swap start and destination"]') as HTMLElement | null)?.click();
    await fixture.whenStable();
    expect(host.stops().map((s) => s.id)).toEqual([...before].reverse());
    fixture.destroy();
  });

  it('adds, removes and moves stops, and fills a trip with fewer than two up', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    host.stops.set([]);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    await vi.waitFor(() => expect(host.stops()).toHaveLength(2));
    const el = fixture.nativeElement as HTMLElement;
    (([...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Add stop'))) as HTMLElement).click();
    await fixture.whenStable();
    expect(host.stops()).toHaveLength(3);
    const input = el.querySelectorAll('input')[1] as HTMLInputElement;
    input.value = 'Gouda';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.stops()[1].name).toBe('Gouda');
    (el.querySelector('button[aria-label="Swap stops 1 and 2"]') as HTMLElement).click();
    await fixture.whenStable();
    expect(host.stops()[0].name).toBe('Gouda');
    (el.querySelector('button[aria-label="Remove Gouda"]') as HTMLElement).click();
    await fixture.whenStable();
    expect(host.stops()).toHaveLength(2);
    fixture.destroy();
  });
});
