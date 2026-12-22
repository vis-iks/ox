import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapRoute } from './map-route';
import { type MapRouteItem, type MapRouteLeg, type MapRouteStop, legSlices, locateStops, progressFraction, splitRoute } from './map-route-model';

const FAST: readonly LngLat[] = [[4.9, 52], [5, 52.02], [5.1, 52]];
const SLOW: readonly LngLat[] = [[4.9, 52], [5, 51.95], [5.1, 52]];
const STOPS: readonly MapRouteStop[] = [
  { id: 'a', position: [4.9, 52], label: 'Start' },
  { id: 'b', position: [5, 52.02] },
  { id: 'c', position: [5.1, 52], icon: 'pi-flag' },
];
const ROUTES: readonly MapRouteItem[] = [
  { id: 'fast', path: FAST, label: 'Fastest' },
  { id: 'slow', path: SLOW },
];

describe('route model', () => {
  it('turns progress into a share, in metres or as a fraction, clamped', () => {
    expect(progressFraction(FAST, 0.25, 'fraction')).toBe(0.25);
    expect(progressFraction(FAST, 5, 'fraction')).toBe(1);
    expect(progressFraction(FAST, null, 'fraction')).toBe(0);
    const half = progressFraction(FAST, 1, 'metres');
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(0.001);
  });

  it('cuts a route into done and rest that meet', () => {
    expect(splitRoute(FAST, 0, 'fraction').done).toBeNull();
    const { done, rest } = splitRoute(FAST, 0.5, 'fraction');
    expect(done?.[0]).toEqual(FAST[0]);
    expect(done?.at(-1)).toEqual(rest[0]);
    expect(rest.at(-1)).toEqual(FAST[2]);
  });

  it('finds each stop along the road in order, and cuts the road into legs', () => {
    const where = locateStops(FAST, STOPS.map((stop) => stop.position));
    expect(where.map((hit) => hit.segment)).toEqual([0, 0, 1]);
    const legs = legSlices(FAST, STOPS);
    expect(legs.map((leg) => [leg.from.id, leg.to.id])).toEqual([['a', 'b'], ['b', 'c']]);
    expect(legs[0].distance + legs[1].distance).toBeGreaterThan(0);
    expect(legs[0].path[0]).toEqual(FAST[0]);
    expect(legSlices(FAST, [STOPS[0]])).toEqual([]);
  });
});

@Component({
  imports: [OxMap, OxMapRoute],
  template: `
    <ox-map style="width: 500px" [camera]="{ center: [5, 52], zoom: 9 }" (onReady)="map = $event">
      <ox-map-route
        layerId="r"
        [routes]="routes"
        [(selectedId)]="selected"
        [stops]="stops"
        [progress]="progress()"
        draggableStops
        (onRouteSelect)="chosen = $event"
        (onStopSelect)="stopped = $event"
        (onLegHover)="leg = $event"
        (onStopMove)="moved = $event"
      />
    </ox-map>
  `,
})
class Host {
  routes = ROUTES;
  stops = STOPS;
  readonly selected = signal<string | null>(null);
  readonly progress = signal<number | null>(0.5);
  map: MapLibreMap | null = null;
  chosen: MapRouteItem | null = null;
  stopped: MapRouteStop | null = null;
  leg: MapRouteLeg | null = null;
  moved: { stop: MapRouteStop; position: LngLat } | null = null;
}

describe('map route', () => {
  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map?.getLayer('r-stops')).toBeTruthy(), 8000);
    const map = host.map as MapLibreMap;
    const fire = (type: 'click' | 'mousemove' | 'mouseout' | 'mousedown' | 'mouseup', at: LngLat): void => {
      const point = map.project([at[0], at[1]]);
      map.fire(type, { point, lngLat: map.unproject(point), originalEvent: new MouseEvent(type), preventDefault: () => undefined });
    };
    const kinds = () => map.querySourceFeatures('r').map((feature) => feature.properties['kind'] as string);
    return { fixture, host, map, fire, kinds, element: fixture.nativeElement as HTMLElement };
  };

  it('draws the edge, the alternative, the chosen route in two parts, the arrows and the stops, in order', async () => {
    const { fixture, map, kinds } = await start();
    const ids = map.getStyle().layers.map((layer) => layer.id).filter((id) => id.startsWith('r-'));
    expect(ids).toEqual(['r-casing', 'r-alt', 'r-leg', 'r-rest', 'r-done', 'r-arrows', 'r-leg-hit', 'r-stops']);
    await vi.waitFor(() => expect(kinds()).toContain('done'), 8000);
    expect([...new Set(kinds())].sort()).toEqual(['done', 'leg', 'rest', 'route']);
    expect(map.getLayoutProperty('r-arrows', 'visibility')).toBe('visible');
    expect(map.getPaintProperty('r-done', 'line-opacity')).toBe(0.45);
    fixture.destroy();
    expect(map.getLayer('r-casing')).toBeUndefined();
    expect(map.getSource('r-stops')).toBeUndefined();
  });

  it('lists routes and stops in the page, and choosing from the list selects', async () => {
    const { fixture, host, element } = await start();
    const routes = [...element.querySelectorAll<HTMLButtonElement>('.ox-map-route-route')];
    expect(routes.map((button) => button.textContent?.replace(/\s+/g, ' ').trim())).toEqual([expect.stringMatching(/^Fastest, /), expect.stringMatching(/^Route 2, /)]);
    expect([...element.querySelectorAll('.ox-map-route-stop')].map((button) => button.textContent?.trim())).toEqual(['Start', 'Stop 2', 'Stop 3']);
    routes[1].click();
    expect(host.selected()).toBe('slow');
    expect(host.chosen?.id).toBe('slow');
    fixture.destroy();
  });

  it('chooses an alternative by a click on it', async () => {
    const { fixture, host, map, fire } = await start();
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([5, 51.95]), { layers: ['r-alt'] }).length).toBeGreaterThan(0), 8000);
    fire('click', [5, 51.95]);
    expect(host.selected()).toBe('slow');
    fixture.destroy();
  });

  it('reports a click on a stop and the leg under the pointer', async () => {
    const { fixture, host, map, fire } = await start();
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([4.9, 52]), { layers: ['r-stops'] }).length).toBeGreaterThan(0), 8000);
    fire('click', [4.9, 52]);
    expect(host.stopped?.id).toBe('a');
    fire('mousemove', [4.95, 52.01]);
    expect(host.leg?.index).toBe(0);
    TestBed.tick();
    expect(map.getFilter('r-leg')).toEqual(['all', ['==', ['get', 'kind'], 'leg'], ['==', ['get', 'index'], 0]]);
    fire('mouseout', [4.95, 52.01]);
    expect(host.leg).toBeNull();
    fixture.destroy();
  });

  it('lets a stop be pulled to a new place', async () => {
    const { fixture, host, map, fire } = await start();
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([5.1, 52]), { layers: ['r-stops'] }).length).toBeGreaterThan(0), 8000);
    fire('mousedown', [5.1, 52]);
    fire('mousemove', [5.15, 52.05]);
    fire('mouseup', [5.15, 52.05]);
    expect(host.moved?.stop.id).toBe('c');
    expect(host.moved?.position[0]).toBeCloseTo(5.15, 3);
    fixture.destroy();
  });
});
