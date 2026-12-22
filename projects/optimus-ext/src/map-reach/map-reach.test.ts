import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { FeatureCollection } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapReach } from './map-reach';
import { type ReachRequest, areaFeatures, areasBounds, reachLegend, reachRequest, sortedSteps, stepColors } from './map-reach-model';

const SQUARE = (size: number): number[][][] => [
  [
    [4.9 - size, 52.37 - size],
    [4.9 + size, 52.37 - size],
    [4.9 + size, 52.37 + size],
    [4.9 - size, 52.37 + size],
    [4.9 - size, 52.37 - size],
  ],
];
const AREAS: FeatureCollection = {
  type: 'FeatureCollection',
  features: [5, 10, 15].map((step) => ({ type: 'Feature', properties: { step }, geometry: { type: 'Polygon', coordinates: SQUARE(step / 1000) } })),
};

describe('reach model', () => {
  it('cleans up steps and spreads colours near to far', () => {
    expect(sortedSteps([15, 5, 5, 0, -3, NaN, 10])).toEqual([5, 10, 15]);
    expect(stepColors(1, ['a', 'b', 'c'])).toEqual(['c']);
    expect(stepColors(3, ['a', 'b', 'c'])).toEqual(['a', 'b', 'c']);
    expect(stepColors(0)).toEqual([]);
  });

  it('asks nothing without an origin and a step, and the same question keeps its key', () => {
    expect(reachRequest(null, 'car', [5], 'minutes')).toBeNull();
    expect(reachRequest([4.9, 52.37], 'car', [], 'minutes')).toBeNull();
    const one = reachRequest([4.9, 52.37], 'car', [10, 5], 'minutes');
    expect(one?.steps).toEqual([5, 10]);
    expect(one?.key).toBe(reachRequest([4.900001, 52.37], 'car', [5, 10], 'minutes')?.key);
    expect(one?.key).not.toBe(reachRequest([4.9, 52.37], 'foot', [5, 10], 'minutes')?.key);
  });

  it('draws the largest first and gives each step its colour', () => {
    const drawn = areaFeatures(AREAS, [5, 10, 15], ['red', 'green', 'blue']);
    expect(drawn.features.map((f) => f.properties?.['step'])).toEqual([15, 10, 5]);
    expect(drawn.features.map((f) => f.properties?.['color'])).toEqual(['blue', 'green', 'red']);
    expect(areaFeatures(null, [5], []).features).toEqual([]);
  });

  it('words the legend and finds the bounds', () => {
    const legend = reachLegend([10, 5], 'minutes', ['red', 'blue'], (n) => `${n} min`, (m) => `${m} m`);
    expect(legend).toEqual([
      { step: 5, color: 'red', label: '5 min' },
      { step: 10, color: 'blue', label: '10 min' },
    ]);
    expect(areasBounds(AREAS)?.[1][0]).toBeCloseTo(4.915, 4);
    expect(areasBounds(null)).toBeNull();
  });
});

@Component({
  imports: [OxMap, OxMapReach],
  template: `
    <ox-map style="width: 500px" [camera]="{ center: [4.9, 52.37], zoom: 13 }" (onReady)="map = $event">
      <ox-map-reach layerId="r" [(origin)]="origin" [(mode)]="mode" [(steps)]="steps" [areas]="areas()" [loading]="loading()" [error]="error()" [delay]="0" (onRequest)="requests.push($event)" />
    </ox-map>
  `,
})
class Host {
  readonly origin = signal<LngLat | null>(null);
  readonly mode = signal('bike');
  readonly steps = signal<readonly number[]>([5, 10, 15]);
  readonly areas = signal<FeatureCollection | null>(null);
  readonly loading = signal(false);
  readonly error = signal<boolean | string>(false);
  readonly requests: ReachRequest[] = [];
  map: MapLibreMap | null = null;
}

describe('OxMapReach', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let map: MapLibreMap;
  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const click = (position: LngLat): void => {
    const point = map.project([position[0], position[1]]);
    map.fire('click', { point, lngLat: map.unproject(point), originalEvent: new MouseEvent('click'), preventDefault: () => undefined });
  };

  beforeEach(async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.map?.getSource('r')).toBeTruthy(), 8000);
    map = fixture.componentInstance.map as MapLibreMap;
  });
  afterEach(() => fixture.destroy());

  it('picks the start with a click and reports the question once', async () => {
    expect(host().textContent).toContain('Click the map to pick a start.');
    click([4.91, 52.375]);
    await vi.waitFor(() => expect(fixture.componentInstance.requests).toHaveLength(1));
    const [request] = fixture.componentInstance.requests;
    expect(request.steps).toEqual([5, 10, 15]);
    expect(request.mode).toBe('bike');
    expect(request.origin[0]).toBeCloseTo(4.91, 2);
    const origin = (await (map.getSource('r-origin') as GeoJSONSource).getData()) as FeatureCollection;
    expect(origin.features).toHaveLength(1);
  });

  it('asks again when the mode or the steps change', async () => {
    fixture.componentInstance.origin.set([4.9, 52.37]);
    await vi.waitFor(() => expect(fixture.componentInstance.requests).toHaveLength(1));
    fixture.componentInstance.mode.set('car');
    await vi.waitFor(() => expect(fixture.componentInstance.requests).toHaveLength(2));
    fixture.componentInstance.steps.set([10]);
    await vi.waitFor(() => expect(fixture.componentInstance.requests).toHaveLength(3));
    expect(fixture.componentInstance.requests[2].steps).toEqual([10]);
  });

  it('draws the answer, nearest on top, with a legend, and shows loading and errors', async () => {
    fixture.componentInstance.origin.set([4.9, 52.37]);
    fixture.componentInstance.areas.set(AREAS);
    await vi.waitFor(async () => {
      const data = (await (map.getSource('r') as GeoJSONSource).getData()) as FeatureCollection;
      expect(data.features.map((f) => f.properties?.['step'])).toEqual([15, 10, 5]);
    });
    expect(map.getLayer('r-fill')).toBeTruthy();
    expect(host().querySelectorAll('li')).toHaveLength(3);
    expect(host().textContent).toContain('5 min');
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(host().querySelector('[role=status]')?.textContent).toContain('Looking up the areas');
    fixture.componentInstance.loading.set(false);
    fixture.componentInstance.error.set(true);
    await fixture.whenStable();
    expect(host().querySelector('[role=status]')?.textContent).toContain('could not be loaded');
  });

  it('takes the layers off the map when it goes', () => {
    fixture.destroy();
    expect(map.getLayer('r-fill')).toBeUndefined();
  });
});
