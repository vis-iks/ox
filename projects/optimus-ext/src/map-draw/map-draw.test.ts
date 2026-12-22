import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { FeatureCollection } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { type DrawEdit, OxMapDraw } from './map-draw';
import {
  type DrawFeature,
  type DrawMode,
  NO_DRAW_HISTORY,
  buildFeature,
  complete,
  dragHandle,
  drawHistory,
  finishesAlone,
  freshId,
  handlesOf,
  removeVertex,
  renderDraft,
  snapPoint,
  snapTargetsOf,
  translate,
  verticesOf,
} from './map-draw-model';

const A: LngLat = [4.9, 52.37];
const B: LngLat = [4.91, 52.37];
const C: LngLat = [4.91, 52.38];
const D: LngLat = [4.9, 52.38];

describe('draw model', () => {
  it('builds each shape from its points', () => {
    expect(buildFeature('point', 'a', [A]).geometry).toEqual({ type: 'Point', coordinates: [4.9, 52.37] });
    expect(buildFeature('line', 'a', [A, B]).geometry.type).toBe('LineString');
    const area = buildFeature('polygon', 'a', [A, B, C]);
    expect(verticesOf(area)).toEqual([A, B, C]);
    const circle = buildFeature('circle', 'a', [A, B]);
    expect(circle.properties.radius).toBeGreaterThan(600);
    expect(circle.properties.center).toEqual(A);
    const box = buildFeature('rectangle', 'a', [A, C]);
    expect(verticesOf(box)).toEqual([A, [4.91, 52.37], C, [4.9, 52.38]]);
  });

  it('knows when a shape is complete and when it finishes alone', () => {
    expect(complete('polygon', [A, B])).toBe(false);
    expect(complete('polygon', [A, B, C])).toBe(true);
    expect(finishesAlone('circle', [A])).toBe(false);
    expect(finishesAlone('circle', [A, B])).toBe(true);
    expect(finishesAlone('line', [A, B, C])).toBe(false);
    expect(freshId([])).toBe('draw-1');
    expect(freshId([{ id: 'draw-4' }, { id: 'x' }])).toBe('draw-5');
  });

  it('has grips for what can be dragged', () => {
    const line = buildFeature('line', 'l', [A, B, C]);
    expect(handlesOf(line).map((h) => h.key)).toEqual(['v0', 'v1', 'v2', 'm0', 'm1']);
    expect(handlesOf(buildFeature('polygon', 'p', [A, B, C])).filter((h) => h.kind === 'midpoint')).toHaveLength(3);
    expect(handlesOf(buildFeature('rectangle', 'r', [A, C])).map((h) => h.kind)).toEqual(['vertex', 'vertex', 'vertex', 'vertex']);
    expect(handlesOf(buildFeature('circle', 'c', [A, B])).map((h) => h.kind)).toEqual(['center', 'edge']);
  });

  it('drags a vertex, adds one from a midpoint, keeps a rectangle square, and moves and resizes a circle', () => {
    const line = buildFeature('line', 'l', [A, B]);
    const [v0] = handlesOf(line);
    expect(verticesOf(dragHandle(line, v0, D))[0]).toEqual(D);
    const middle = handlesOf(line).find((h) => h.kind === 'midpoint');
    const inserted = dragHandle(line, middle!, C);
    expect(verticesOf(inserted)).toEqual([A, C, B]);
    const box = buildFeature('rectangle', 'r', [A, C]);
    const moved = dragHandle(box, handlesOf(box)[2], [4.92, 52.39]);
    expect(verticesOf(moved)).toEqual([A, [4.92, 52.37], [4.92, 52.39], [4.9, 52.39]]);
    const circle = buildFeature('circle', 'c', [A, B]);
    const bigger = dragHandle(circle, handlesOf(circle)[1], [4.93, 52.37]);
    expect(bigger.properties.radius).toBeGreaterThan(circle.properties.radius!);
    const shifted = dragHandle(circle, handlesOf(circle)[0], [5, 53]);
    expect(shifted.properties.center).toEqual([5, 53]);
    expect(shifted.properties.radius).toBe(circle.properties.radius);
    expect(translate(circle, [1, 1]).properties.center).toEqual([5.9, 53.37]);
  });

  it('removes a vertex only while enough are left', () => {
    const line = buildFeature('line', 'l', [A, B, C]);
    expect(verticesOf(removeVertex(line, 1)!)).toEqual([A, C]);
    expect(removeVertex(buildFeature('line', 'l', [A, B]), 0)).toBeNull();
    expect(removeVertex(buildFeature('polygon', 'p', [A, B, C]), 0)).toBeNull();
    expect(removeVertex(buildFeature('rectangle', 'r', [A, C]), 0)).toBeNull();
  });

  it('draws the shape in progress with the pointer as its next point', () => {
    expect(renderDraft(null, [A], null).features).toEqual([]);
    expect(renderDraft('line', [A], B).features.map((f) => f.geometry.type)).toEqual(['LineString', 'Point']);
    expect(renderDraft('polygon', [A, B], C).features[0].geometry.type).toBe('Polygon');
    expect(renderDraft('circle', [A], B).features[0].geometry.type).toBe('Polygon');
  });

  it('steps back and forward through the history', () => {
    const one = [buildFeature('point', 'a', [A])];
    const first = drawHistory.commit(NO_DRAW_HISTORY, [], one);
    const back = drawHistory.undo(first.state, first.present);
    expect(back.present).toEqual([]);
    expect(drawHistory.redo(back.state, back.present).present).toBe(one);
    expect(drawHistory.undo(NO_DRAW_HISTORY, one).present).toBe(one);
  });

  it('snaps to the nearest vertex, else a side, within the radius', () => {
    const targets = snapTargetsOf({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[0, 0], [100, 0]] } }] });
    const projection = { project: (p: LngLat) => ({ x: p[0], y: p[1] }), unproject: (p: { x: number; y: number }): LngLat => [p.x, p.y] };
    expect(snapPoint([3, 4], targets, projection, 10)).toEqual({ at: [0, 0], snapped: 'vertex' });
    expect(snapPoint([50, 4], targets, projection, 10)).toEqual({ at: [50, 0], snapped: 'side' });
    expect(snapPoint([50, 40], targets, projection, 10)).toEqual({ at: [50, 40], snapped: null });
    expect(snapPoint([3, 4], targets, projection, 0).snapped).toBeNull();
    expect(snapTargetsOf({ type: 'FeatureCollection', features: [{ type: 'Feature', id: 'x', properties: {}, geometry: { type: 'Point', coordinates: [1, 1] } }] }, 'x').vertices).toEqual([]);
  });
});

@Component({
  imports: [OxMap, OxMapDraw],
  template: `
    <ox-map style="width: 500px" [camera]="{ center: [4.905, 52.375], zoom: 13 }" (onReady)="map = $event">
      <ox-map-draw layerId="d" [(features)]="features" [(mode)]="mode" [(selected)]="selected" [snapTo]="snapTo()" [once]="once()" (onDraw)="drawn.push($event)" (onEdit)="edits.push($event)" (onDelete)="deleted.push($event)" />
    </ox-map>
  `,
})
class Host {
  readonly features = signal<readonly DrawFeature[]>([]);
  readonly mode = signal<DrawMode>('polygon');
  readonly selected = signal<string | null>(null);
  readonly snapTo = signal<FeatureCollection | null>(null);
  readonly once = signal(false);
  readonly drawn: DrawFeature[] = [];
  readonly edits: DrawEdit[] = [];
  readonly deleted: DrawFeature[] = [];
  map: MapLibreMap | null = null;
}

describe('OxMapDraw', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let map: MapLibreMap;
  let draw: OxMapDraw;
  const host = (): Host => fixture.componentInstance;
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
  const mouse = (type: 'mousedown' | 'mousemove' | 'mouseup', position: LngLat): void => {
    map.fire(type, { ...at(position), originalEvent: new MouseEvent(type, { button: 0 }) });
  };
  const sourceData = async (id: string): Promise<FeatureCollection> => (await (map.getSource(id) as GeoJSONSource).getData()) as FeatureCollection;

  beforeEach(async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(host().map?.getLayer('d-handles')).toBeTruthy(), 8000);
    map = host().map as MapLibreMap;
    draw = fixture.debugElement.query((e) => e.componentInstance instanceof OxMapDraw).componentInstance as OxMapDraw;
  });
  afterEach(() => fixture.destroy());

  it('draws an area point by point and finishes it with Enter, selecting it', async () => {
    click(A);
    click(B);
    expect(draw.draft()).toHaveLength(2);
    key({ key: 'Enter' });
    expect(host().features()).toHaveLength(0);
    click(C);
    await vi.waitFor(async () => expect((await sourceData('d-draft')).features.length).toBeGreaterThan(3));
    key({ key: 'Enter' });
    expect(host().features()).toHaveLength(1);
    expect(host().features()[0].properties.shape).toBe('polygon');
    expect(host().selected()).toBe('draw-1');
    expect(host().drawn).toHaveLength(1);
    expect(draw.draft()).toEqual([]);
    await vi.waitFor(async () => expect((await sourceData('d-handles')).features).toHaveLength(6));
  });

  it('finishes a line on a double click without adding its second click, and a point and a circle by themselves', () => {
    host().mode.set('line');
    fixture.detectChanges();
    click(A);
    click(B);
    click(C, 2);
    map.fire('dblclick', { ...at(C), originalEvent: new MouseEvent('dblclick'), preventDefault: () => undefined });
    expect(verticesOf(host().features()[0])).toHaveLength(2);
    host().mode.set('point');
    fixture.detectChanges();
    click(D);
    expect(host().features().map((f) => f.properties.shape)).toEqual(['line', 'point']);
    host().mode.set('circle');
    fixture.detectChanges();
    click(A);
    click(B);
    expect(host().features().at(-1)?.properties.shape).toBe('circle');
    expect(host().features().at(-1)?.properties.radius).toBeGreaterThan(600);
  });

  it('finishes by pressing the last point again, and goes back to select with once', () => {
    host().once.set(true);
    fixture.detectChanges();
    click(A);
    click(B);
    click(C);
    click(C);
    expect(host().features()).toHaveLength(1);
    expect(host().mode()).toBe('select');
  });

  it('takes the last point back with Backspace, cancels with Escape, and undoes and redoes', () => {
    click(A);
    click(B);
    key({ key: 'Backspace' });
    expect(draw.draft()).toEqual([A].map((p) => expect.arrayContaining([expect.closeTo(p[0], 3)])));
    key({ key: 'Escape' });
    expect(draw.draft()).toEqual([]);
    for (const p of [A, B, C]) click(p);
    key({ key: 'Enter' });
    expect(host().features()).toHaveLength(1);
    key({ key: 'z', ctrlKey: true });
    expect(host().features()).toHaveLength(0);
    expect(draw.canRedo()).toBe(true);
    key({ key: 'z', ctrlKey: true, shiftKey: true });
    expect(host().features()).toHaveLength(1);
  });

  it('selects a shape by a click, drags a vertex, and deletes it', async () => {
    const polygon = buildFeature('polygon', 'draw-1', [A, B, C]);
    host().features.set([polygon]);
    host().mode.set('select');
    fixture.detectChanges();
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([4.9067, 52.3733]), { layers: ['d-fill'] }).length).toBeGreaterThan(0));
    click([4.9067, 52.3733]);
    expect(host().selected()).toBe('draw-1');
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([B[0], B[1]]), { layers: ['d-handles'] }).length).toBeGreaterThan(0));
    mouse('mousedown', B);
    mouse('mousemove', [4.92, 52.36]);
    mouse('mouseup', [4.92, 52.36]);
    expect(verticesOf(host().features()[0])[1][0]).toBeCloseTo(4.92, 3);
    expect(host().edits.map((e) => e.action)).toEqual(['vertex']);
    key({ key: 'Delete' });
    expect(host().features()).toEqual([]);
    expect(host().deleted).toHaveLength(1);
    expect(host().selected()).toBeNull();
    key({ key: 'z', ctrlKey: true });
    expect(host().features()).toHaveLength(1);
  });

  it('snaps a new point to the vertices of the shapes it is given', () => {
    host().snapTo.set({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [4.9, 52.37] } }] });
    fixture.detectChanges();
    const near = map.unproject([map.project([4.9, 52.37]).x + 3, map.project([4.9, 52.37]).y + 2]);
    host().mode.set('line');
    fixture.detectChanges();
    map.fire('click', { point: map.project(near), lngLat: near, originalEvent: new MouseEvent('click'), preventDefault: () => undefined });
    expect(draw.draft()[0]).toEqual([4.9, 52.37]);
  });

  it('forgets the history when the page replaces the shapes, and takes its layers off when it goes', () => {
    for (const p of [A, B, C]) click(p);
    key({ key: 'Enter' });
    expect(draw.canUndo()).toBe(true);
    host().features.set([]);
    fixture.detectChanges();
    expect(draw.canUndo()).toBe(false);
    fixture.destroy();
    expect(map.getLayer('d-fill')).toBeUndefined();
    expect(map.getSource('d')).toBeUndefined();
  });
});
