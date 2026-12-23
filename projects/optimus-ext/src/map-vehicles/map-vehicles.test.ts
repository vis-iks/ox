import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { OxMap } from 'optimus-ext/map';
import { TRANSIT_MODES, transitModeTokens } from 'optimus-ext/transit-line';
import { provideTestMap } from '../../testing/map';
import { OxMapVehicles } from './map-vehicles';
import { type PlacedVehicle, type Vehicle, type VehicleTrip, placeVehicles, vehicleAt, vehicleOfTrip } from './map-vehicles-model';
import { mapVehiclesTokens } from './map-vehicles-tokens';

const START = Date.UTC(2026, 9, 11, 7, 0);
const at = (minute: number): number => START + minute * 60_000;
const T = (minute: number): string => new Date(at(minute)).toISOString();

/** Due east along a parallel, then north: two hops with a stop between. */
const TRAM: Vehicle = {
  id: 't1',
  mode: 'tram',
  line: '2',
  hops: [
    { from: 'A', to: 'B', departure: T(0), arrival: T(2), delay: 0, path: [[4.9, 52.37], [4.92, 52.37]] },
    { from: 'B', to: 'C', departure: T(4), arrival: T(6), delay: 1, path: [[4.92, 52.37], [4.92, 52.38]] },
  ],
};

describe('vehicleAt', () => {
  it('moves along the hop in proportion to the time gone', () => {
    const half = vehicleAt(TRAM, at(1));
    expect(half).toMatchObject({ moving: true, next: 'B', nextAt: T(2) });
    expect(half?.position[0]).toBeCloseTo(4.91, 3);
    expect(half?.heading).toBeCloseTo(90, 0);
  });

  it('stands at the stop between two hops, then goes on', () => {
    expect(vehicleAt(TRAM, at(3))).toMatchObject({ moving: false, position: [4.92, 52.37], next: 'B', delay: 1 });
    expect(vehicleAt(TRAM, at(5))?.heading).toBeCloseTo(0, 0);
  });

  it('shows up a minute before its first hop and goes a minute after its last', () => {
    expect(vehicleAt(TRAM, at(-0.5))?.moving).toBe(false);
    expect(vehicleAt(TRAM, at(-2))).toBeNull();
    expect(vehicleAt(TRAM, at(-20), Infinity)).toMatchObject({ next: 'A', nextAt: T(0) });
    expect(vehicleAt(TRAM, at(6.5))?.position).toEqual([4.92, 52.38]);
    expect(vehicleAt(TRAM, at(8))).toBeNull();
    expect(vehicleAt({ hops: [] }, at(0))).toBeNull();
  });

  it('places only those that are there', () => {
    expect(placeVehicles([TRAM, { ...TRAM, id: 'late', hops: [{ ...TRAM.hops[0], departure: T(60), arrival: T(62) }] }], at(1)).map(({ vehicle }) => vehicle.id)).toEqual(['t1']);
  });
});

describe('vehicleOfTrip', () => {
  const trip: VehicleTrip = {
    id: 't1',
    mode: 'tram',
    line: '2',
    calls: [
      { name: 'A', position: [4.9, 52.37], departure: T(0) },
      { name: 'B', position: [4.92, 52.37], arrival: T(2), departure: T(4) },
      { name: 'C', position: [4.92, 52.38], arrival: T(6) },
    ],
    path: [[4.9, 52.37], [4.91, 52.37], [4.92, 52.37], [4.92, 52.375], [4.92, 52.38]],
  };

  it('cuts the line at each stop', () => {
    const vehicle = vehicleOfTrip(trip) as Vehicle;
    expect(vehicle).toMatchObject({ id: 't1', mode: 'tram', line: '2' });
    expect(vehicle.hops.map((hop) => `${hop.from}-${hop.to}`)).toEqual(['A-B', 'B-C']);
    expect(vehicle.hops[1].path[0]).toEqual([4.92, 52.37]);
    expect(vehicleAt(vehicle, at(1))?.position[0]).toBeCloseTo(4.91, 3);
  });

  it('goes through a cancelled stop without stopping', () => {
    const vehicle = vehicleOfTrip({ ...trip, calls: trip.calls.map((call) => (call.name === 'B' ? { ...call, cancelled: true } : call)) }) as Vehicle;
    expect(vehicle.hops.map((hop) => `${hop.from}-${hop.to}`)).toEqual(['A-C']);
    expect(vehicle.hops[0].path).toHaveLength(5);
  });

  it('is nothing without a line or times', () => {
    expect(vehicleOfTrip({ ...trip, path: [] })).toBeNull();
    expect(vehicleOfTrip({ ...trip, calls: trip.calls.map(({ name, position }) => ({ name, position })) })).toBeNull();
  });
});

describe('map vehicle tokens', () => {
  it('are the colours of ox-transit-line', () => {
    for (const scheme of ['light', 'dark'] as const) for (const mode of TRANSIT_MODES) expect(mapVehiclesTokens.colorScheme[scheme][mode]).toEqual(transitModeTokens[scheme][mode]);
  });
});

@Component({
  imports: [OxMap, OxMapVehicles],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [4.91, 52.37], zoom: 13 }" (onReady)="map = $event">
      <ox-map-vehicles layerId="v" [vehicles]="vehicles" [now]="now()" [(selectedId)]="selected" (onSelect)="picked = $event" />
    </ox-map>
  `,
})
class Host {
  readonly vehicles = [TRAM];
  readonly now = signal(at(1));
  readonly selected = signal<string | null>(null);
  map: MapLibreMap | null = null;
  picked: PlacedVehicle | null = null;
}

describe('OxMapVehicles', () => {
  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map?.getLayer('v-points')).toBeTruthy(), 8000);
    return { fixture, host, map: host.map as MapLibreMap, element: fixture.nativeElement as HTMLElement };
  };
  const drawnAt = (map: MapLibreMap, spot: [number, number]) => map.queryRenderedFeatures(map.project(spot), { layers: ['v-points'] }).length;

  it('draws a vehicle where it is and moves it with the time', async () => {
    const { fixture, host, map } = await start();
    await vi.waitFor(() => expect(drawnAt(map, [4.91, 52.37])).toBe(1), 8000);
    host.now.set(at(3));
    await vi.waitFor(() => expect(drawnAt(map, [4.92, 52.37])).toBe(1), 8000);
    expect(drawnAt(map, [4.91, 52.37])).toBe(0);
    fixture.destroy();
  });

  it('selects one by a click, and rings it', async () => {
    const { fixture, host, map } = await start();
    await vi.waitFor(() => expect(drawnAt(map, [4.91, 52.37])).toBe(1), 8000);
    const point = map.project([4.91, 52.37]);
    map.fire('click', { point, lngLat: map.unproject(point), originalEvent: new MouseEvent('click') });
    expect(host.selected()).toBe('t1');
    expect(host.picked?.at.next).toBe('B');
    await vi.waitFor(() => expect(map.getFilter('v-ring')).toEqual(['==', ['get', 'id'], 't1']), 4000);
    fixture.destroy();
  });

  it('lists the vehicles in the page and takes them away when they are gone', async () => {
    const { fixture, host, element } = await start();
    const button = element.querySelector('.ox-mapvehicles-item') as HTMLButtonElement;
    expect(button.textContent).toBe('Tram 2, next stop B');
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    host.now.set(at(20));
    fixture.detectChanges();
    expect(element.querySelector('.ox-mapvehicles-item')).toBeNull();
    fixture.destroy();
  });
});
