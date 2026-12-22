import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapMeasure } from './map-measure';
import {
  EMPTY_MEASURE,
  type MeasureResult,
  type MeasureValue,
  addPoint,
  labelMinZoom,
  measureHistory,
  measureLegs,
  measureTotals,
  movePoint,
  NO_HISTORY,
  removePoint,
  withKind,
} from './map-measure-model';

const A: LngLat = [4.9, 52.37];
const B: LngLat = [4.91, 52.37];
const C: LngLat = [4.91, 52.38];

describe('measure model', () => {
  it('edits points and keeps what it was given', () => {
    const one = addPoint(EMPTY_MEASURE, [4.123456789, 52]);
    expect(one.points).toEqual([[4.123457, 52]]);
    expect(movePoint(one, 0, B).points).toEqual([B]);
    expect(movePoint(one, 3, B)).toBe(one);
    expect(removePoint(one, 0).points).toEqual([]);
    expect(withKind(one, 'area').kind).toBe('area');
    expect(withKind(one, 'line')).toBe(one);
  });

  it('measures legs that add up to the total, the closing leg of an area included', () => {
    const line: MeasureValue = { kind: 'line', points: [A, B, C] };
    const legs = measureLegs(line);
    expect(legs).toHaveLength(2);
    expect(legs.reduce((sum, leg) => sum + leg.length, 0)).toBeCloseTo(measureTotals(line).length, 3);
    const area: MeasureValue = { kind: 'area', points: [A, B, C] };
    expect(measureLegs(area)).toHaveLength(3);
    expect(measureTotals(area).area).toBeGreaterThan(0);
    expect(measureTotals(line).area).toBeNull();
    expect(measureLegs({ kind: 'line', points: [A] })).toEqual([]);
  });

  it('cuts a snapped line at the vertex nearest each point', () => {
    const snapped: LngLat[] = [A, [4.905, 52.372], B, [4.912, 52.375], C];
    const legs = measureLegs({ kind: 'line', points: [A, B, C] }, snapped);
    expect(legs.map((leg) => leg.line.length)).toEqual([3, 3]);
    expect(legs.reduce((sum, leg) => sum + leg.length, 0)).toBeCloseTo(measureTotals({ kind: 'line', points: [A, B, C] }, snapped).length, 3);
  });

  it('steps back and forward through the history', () => {
    const one = addPoint(EMPTY_MEASURE, A);
    const two = addPoint(one, B);
    let state = NO_HISTORY;
    let present = EMPTY_MEASURE;
    for (const next of [one, two]) ({ state, present } = measureHistory.commit(state, present, next));
    ({ state, present } = measureHistory.undo(state, present));
    expect(present).toBe(one);
    ({ state, present } = measureHistory.redo(state, present));
    expect(present).toBe(two);
    ({ state, present } = measureHistory.undo(state, present));
    expect(state.future).toHaveLength(1);
    ({ state } = measureHistory.commit(state, present, EMPTY_MEASURE));
    expect(state.future).toEqual([]);
  });

  it('labels a leg from the zoom where it is long enough', () => {
    expect(labelMinZoom(1000, 52)).toBeLessThan(labelMinZoom(100, 52));
    expect(labelMinZoom(0, 52)).toBe(99);
  });
});

@Component({
  imports: [OxMap, OxMapMeasure],
  template: `
    <ox-map style="width: 500px" [camera]="{ center: [4.905, 52.375], zoom: 13 }" (onReady)="map = $event">
      <ox-map-measure layerId="m" [(value)]="value" [line]="line()" [active]="active()" [(hover)]="hover" (onFinish)="results.push($event)" />
    </ox-map>
  `,
})
class Host {
  readonly value = signal<MeasureValue>(EMPTY_MEASURE);
  readonly line = signal<readonly LngLat[] | null>(null);
  readonly active = signal(true);
  readonly hover = signal<number | null>(null);
  readonly results: MeasureResult[] = [];
  map: MapLibreMap | null = null;
}

describe('OxMapMeasure', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let map: MapLibreMap;
  let measure: OxMapMeasure;
  const at = (position: LngLat) => {
    const point = map.project([position[0], position[1]]);
    return { point, lngLat: map.unproject(point), preventDefault: () => undefined };
  };
  const click = (position: LngLat, detail = 1): void => {
    map.fire('click', { ...at(position), originalEvent: new MouseEvent('click', { detail }) });
  };
  const key = (init: KeyboardEventInit): void => {
    map.getCanvas().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  };
  const points = (): readonly LngLat[] => fixture.componentInstance.value().points;

  beforeEach(async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.map?.getLayer('m-vertices')).toBeTruthy(), 8000);
    map = fixture.componentInstance.map as MapLibreMap;
    measure = fixture.debugElement.query((e) => e.componentInstance instanceof OxMapMeasure).componentInstance as OxMapMeasure;
  });
  afterEach(() => fixture.destroy());

  it('adds a point per click, measures, and undoes and redoes', () => {
    click(A);
    click(B);
    click(C);
    expect(points()).toHaveLength(3);
    expect(measure.totals().length).toBeGreaterThan(1500);
    expect(measure.legs()).toHaveLength(2);
    measure.undo();
    expect(points()).toHaveLength(2);
    expect(measure.canRedo()).toBe(true);
    measure.redo();
    expect(points()).toHaveLength(3);
    expect(measure.text()).toMatch(/km$/);
  });

  it('finishes on a double click as one click plus the finish, and then takes no more points', () => {
    click(A);
    click(B);
    click(C, 1);
    click(C, 2);
    map.fire('dblclick', { ...at(C), originalEvent: new MouseEvent('dblclick') });
    expect(points()).toHaveLength(3);
    expect(measure.finished()).toBe(true);
    expect(fixture.componentInstance.results).toHaveLength(1);
    expect(fixture.componentInstance.results[0].legs).toHaveLength(2);
    click([4.92, 52.39]);
    expect(points()).toHaveLength(3);
    measure.clear();
    expect(measure.finished()).toBe(false);
    click(A);
    expect(points()).toHaveLength(1);
  });

  it('draws its layers, and takes them off with it', async () => {
    click(A);
    click(B);
    await vi.waitFor(() => expect(map.getLayer('m-line')).toBeTruthy());
    expect(map.getLayer('m-fill')).toBeTruthy();
    expect(map.getLayer('m-guide')).toBeTruthy();
    await vi.waitFor(async () => {
      const data = (await (map.getSource('m') as GeoJSONSource).getData()) as { features: unknown[] };
      expect(data.features.length).toBeGreaterThanOrEqual(3);
    });
    fixture.destroy();
    expect(map.getLayer('m-line')).toBeUndefined();
    expect(map.getSource('m-legs')).toBeUndefined();
  });

  it('drags a point to a new place and does not add one at the end of the drag', async () => {
    click(A);
    click(B);
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([A[0], A[1]]), { layers: ['m-vertices'] })).toHaveLength(1), 8000);
    map.fire('mousedown', { ...at(A), originalEvent: new MouseEvent('mousedown', { button: 0 }) });
    map.fire('mousemove', { ...at(C), originalEvent: new MouseEvent('mousemove') });
    map.fire('mouseup', { ...at(C), originalEvent: new MouseEvent('mouseup') });
    map.fire('click', { ...at(C), originalEvent: new MouseEvent('click', { detail: 1 }) });
    expect(points()).toHaveLength(2);
    expect(points()[0][1]).toBeCloseTo(C[1], 4);
    measure.undo();
    expect(points()[0][1]).toBeCloseTo(A[1], 4);
  });

  it('removes a point with a right click on it, and the last with Backspace', async () => {
    click(A);
    click(B);
    click(C);
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([B[0], B[1]]), { layers: ['m-vertices'] })).toHaveLength(1), 8000);
    map.fire('contextmenu', { ...at(B), originalEvent: new MouseEvent('contextmenu') });
    expect(points().map((p) => p[1])).toEqual([A[1], C[1]].map((v) => expect.closeTo(v, 4)));
    key({ key: 'Backspace' });
    expect(points()).toHaveLength(1);
  });

  it('works from the keyboard: Enter finishes, Ctrl+Z undoes, Escape clears', () => {
    click(A);
    click(B);
    key({ key: 'Enter' });
    expect(measure.finished()).toBe(true);
    key({ key: 'z', ctrlKey: true });
    expect(points()).toHaveLength(1);
    key({ key: 'z', ctrlKey: true, shiftKey: true });
    expect(points()).toHaveLength(2);
    key({ key: 'Escape' });
    expect(points()).toHaveLength(0);
    key({ key: 'z', ctrlKey: true });
    expect(points()).toHaveLength(2);
  });

  it('measures the line given for a snapped drawing, cut at each point', () => {
    click(A);
    click(B);
    click(C);
    const straight = measure.totals().length;
    fixture.componentInstance.line.set([A, [4.905, 52.38], B, [4.912, 52.385], C]);
    fixture.detectChanges();
    expect(measure.totals().length).toBeGreaterThan(straight);
    expect(measure.legs().map((leg) => leg.line.length)).toEqual([3, 3]);
  });

  it('takes no clicks while it is not active, and keeps what it has', () => {
    click(A);
    fixture.componentInstance.active.set(false);
    fixture.detectChanges();
    click(B);
    expect(points()).toHaveLength(1);
  });

  it('forgets the history when the value is replaced from outside', async () => {
    click(A);
    click(B);
    fixture.componentInstance.value.set({ kind: 'area', points: [A, B, C] });
    fixture.detectChanges();
    await vi.waitFor(() => expect(measure.canUndo()).toBe(false));
  });
});
