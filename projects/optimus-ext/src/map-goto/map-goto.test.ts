import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapGoto, type MapGo } from './map-goto';
import { type GotoPlace, type GotoTarget, frameOfTarget, matchPlaces, plain, resolveGoto } from './map-goto-model';

const PLACES: GotoPlace[] = [
  { id: 'ams', label: 'Amsterdam', detail: 'North Holland', target: { position: [4.9, 52.37] } },
  { id: 'ams2', label: 'Amstelveen', detail: 'North Holland', target: { position: [4.85, 52.3] } },
  { id: 'utr', label: 'Utrecht', target: { box: [[5.0, 52.05], [5.2, 52.15]] } },
  { id: 'zur', label: 'Zürich', target: { position: [8.54, 47.37], zoom: 12 } },
];

describe('map goto model', () => {
  it('compares names without accents or case', () => {
    expect(plain('  ZÜRICH  ')).toBe('zurich');
  });

  it('finds places holding every word, those that start with it first', () => {
    expect(matchPlaces(PLACES, 'ams').map((place) => place.id)).toEqual(['ams2', 'ams']);
    expect(matchPlaces(PLACES, 'holland ams').map((place) => place.id)).toEqual(['ams2', 'ams']);
    expect(matchPlaces(PLACES, 'zurich').map((place) => place.id)).toEqual(['zur']);
    expect(matchPlaces(PLACES, 'xyz')).toEqual([]);
    expect(matchPlaces(PLACES, '', 2)).toHaveLength(2);
  });

  it('reads coordinates, with the order said when it was assumed', () => {
    const decimal = resolveGoto('52.37, 4.89', [], 'lat-lon', 14);
    expect(decimal).toMatchObject({ ok: true, kind: 'coordinates', position: [4.89, 52.37], assumed: true, target: { position: [4.89, 52.37], zoom: 14 } });
    expect(resolveGoto('52°22′ N 4°53′ E')).toMatchObject({ ok: true, format: 'dms', assumed: false });
    expect(resolveGoto('4.89, 152.37')).toMatchObject({ ok: true, position: [152.37, 4.89], assumed: false });
    expect(resolveGoto('10, 20')).toMatchObject({ ok: true, assumed: true });
    expect(resolveGoto('10, 20', [], 'lon-lat')).toMatchObject({ ok: true, position: [10, 20] });
  });

  it('says why text is not somewhere to go', () => {
    expect(resolveGoto('  ')).toEqual({ ok: false, reason: 'empty' });
    expect(resolveGoto('200, 190')).toEqual({ ok: false, reason: 'latitude' });
    expect(resolveGoto('52.37')).toMatchObject({ ok: false, reason: 'format' });
    expect(resolveGoto('nowhere')).toEqual({ ok: false, reason: 'format' });
    expect(resolveGoto('nowhere', PLACES)).toEqual({ ok: false, reason: 'noPlace' });
    // Two places hold the text: not one to choose.
    expect(resolveGoto('ams', PLACES)).toEqual({ ok: false, reason: 'noPlace' });
  });

  it('goes to a place by its name, or by a part that only it holds', () => {
    expect(resolveGoto('amsterdam', PLACES)).toMatchObject({ ok: true, kind: 'place', place: { id: 'ams' } });
    expect(resolveGoto('zurich', PLACES)).toMatchObject({ ok: true, kind: 'place', place: { id: 'zur' } });
    expect(resolveGoto('utre', PLACES)).toMatchObject({ ok: true, kind: 'place', place: { id: 'utr' } });
  });

  it('makes a camera of a point, an area or a saved view', () => {
    expect(frameOfTarget({ position: [5, 52] }, 15)).toEqual({ center: [5, 52], zoom: 15 });
    expect(frameOfTarget({ position: [5, 52], zoom: 9 }, 15)).toEqual({ center: [5, 52], zoom: 9 });
    expect(frameOfTarget({ box: [[4, 51], [6, 53]] })).toMatchObject({ center: [5, 52], bounds: [[4, 51], [6, 53]] });
    expect(frameOfTarget({ view: { center: [5, 52], zoom: 7, bearing: 30 } })).toMatchObject({ center: [5, 52], zoom: 7, bearing: 30 });
  });
});

@Component({
  imports: [OxMap, OxMapGoto],
  template: `
    <ox-map style="width: 600px" [camera]="{ center: [0, 0], zoom: 3 }" (onReady)="map = $event">
      <ox-map-goto oxCorner="top-left" [places]="places" [target]="target()" [inset]="inset" (onGo)="goes.push($event)" (onInvalid)="problems.push($event)" />
    </ox-map>
  `,
})
class Host {
  map: MapLibreMap | null = null;
  readonly places = PLACES;
  readonly target = signal<GotoTarget | null>(null);
  readonly inset = { left: 200, right: 0, top: 0, bottom: 0 };
  readonly goes: MapGo[] = [];
  readonly problems: string[] = [];
}

describe('map goto', () => {
  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(host.map).toBeTruthy(), 8000);
    const input = root.querySelector('input') as HTMLInputElement;
    const type = async (value: string) => {
      input.focus();
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
    };
    const key = (name: string) => input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    return { fixture, host, root, input, type, key, map: host.map as MapLibreMap };
  };

  it('moves the map to typed coordinates, clear of what covers it, and reports it', async () => {
    const { fixture, host, type, key, map } = await start();
    await type('52.37, 4.89');
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
    key('Enter');
    await vi.waitFor(() => expect(map.getZoom()).toBeCloseTo(15, 0), 8000);
    expect(host.goes).toHaveLength(1);
    expect(host.goes[0]).toMatchObject({ kind: 'coordinates', position: [4.89, 52.37], text: '52.37, 4.89' });
    // The point sits in the middle of what the 200 px panel on the left leaves free: east of the map's centre.
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain('Read as latitude, longitude'));
    const point = map.project([4.89, 52.37]);
    expect(point.x).toBeCloseTo(200 + (600 - 200) / 2, -1);
    fixture.destroy();
  });

  it('says why it cannot go, in words, and clears it when typing goes on', async () => {
    const { fixture, host, root, type, key } = await start();
    await type('95, 200');
    key('Enter');
    await vi.waitFor(() => expect(root.querySelector('[role="status"]')?.textContent).toContain('Latitude is between'));
    expect(host.problems).toEqual(['latitude']);
    expect(root.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
    await type('52');
    await vi.waitFor(() => expect(root.querySelector('[role="status"]')).toBeNull());
    fixture.destroy();
  });

  it('suggests places as you type and goes to the one chosen with the keys', async () => {
    const { fixture, host, root, input, type, key, map } = await start();
    await type('ams');
    await vi.waitFor(() => expect(root.querySelectorAll('[role="option"]')).toHaveLength(2));
    expect(input.getAttribute('aria-expanded')).toBe('true');
    key('ArrowDown');
    key('ArrowDown');
    await vi.waitFor(() => expect(root.querySelectorAll('[role="option"]')[1].getAttribute('aria-selected')).toBe('true'));
    expect(input.getAttribute('aria-activedescendant')).toBe(root.querySelectorAll('[role="option"]')[1].id);
    key('Enter');
    await vi.waitFor(() => expect(host.goes[0]?.place?.id).toBe('ams'));
    await vi.waitFor(() => expect(input.value).toBe('Amsterdam'));
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(4.9, 0), 8000);
    expect(root.querySelector('[role="listbox"]')).toBeNull();
    fixture.destroy();
  });

  it('closes the list on Escape and goes where the page says with `target`', async () => {
    const { fixture, host, root, type, key, map } = await start();
    await type('ut');
    await vi.waitFor(() => expect(root.querySelector('[role="listbox"]')).toBeTruthy());
    key('Escape');
    await vi.waitFor(() => expect(root.querySelector('[role="listbox"]')).toBeNull());
    host.target.set({ position: [8.54, 47.37], zoom: 12 });
    await vi.waitFor(() => expect(map.getZoom()).toBeCloseTo(12, 0), 8000);
    expect(host.goes).toHaveLength(0);
    fixture.destroy();
  });
});
