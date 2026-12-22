import { Component, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MAP_CONTROLLER } from 'optimus-ext/geo';
import { type MapBasemap, OX_MAP, injectDrawing } from 'optimus-ext/maplibre';
import { provideTestMap } from '../../testing/map';
import { OxMap } from './map';
import { type MapView, roundView, sameView } from './map-model';

const style = (id: string): MapBasemap => ({ version: 8, sources: {}, layers: [{ id, type: 'background', paint: { 'background-color': '#abc' } }] });

/** A part: finds the map by itself, and draws a layer that must survive a basemap swap. */
@Component({ selector: 'ox-test-part', template: 'zoom {{ controller.camera()?.zoom }}' })
class Part {
  readonly controller = inject(MAP_CONTROLLER);
  readonly ref = inject(OX_MAP);
  constructor() {
    injectDrawing(
      (map) => {
        if (!map.getSource('mine')) map.addSource('mine', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        if (!map.getLayer('mine')) map.addLayer({ id: 'mine', type: 'line', source: 'mine' });
      },
      (map) => {
        map.removeLayer('mine');
        map.removeSource('mine');
      },
    );
  }
}

@Component({
  imports: [OxMap, Part],
  template: `
    <div style="width: 400px">
      <ox-map style="height: 420px" [basemap]="basemap()" [(camera)]="camera" ariaLabel="Shops" [pt]="{ canvas: { 'data-x': 'y' } }">
        @if (part()) {
          <ox-test-part />
        }
        <b oxCorner="top-right"></b>
      </ox-map>
    </div>
  `,
})
class Host {
  readonly basemap = signal<MapBasemap | null>(style('first'));
  readonly camera = signal<MapView | null>({ center: [4.9, 52.37], zoom: 12 });
  readonly part = signal(true);
}

describe('OxMap', () => {
  let fixture: ComponentFixture<Host>;
  let host: HTMLElement;
  const ox = (): OxMap => fixture.debugElement.query((e) => e.componentInstance instanceof OxMap).componentInstance as OxMap;
  const layers = (): string[] => (ox().map()?.getStyle().layers ?? []).map((l) => l.id).filter((id) => !id.startsWith('ox-'));

  beforeEach(async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    host = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(layers()).toEqual(['first', 'mine']), 8000);
  });
  afterEach(() => fixture.destroy());

  it('puts parts inside it on the map, in a corner or over it, and names the map', () => {
    expect(host.querySelector('.ox-map-corner-top-right b')).toBeTruthy();
    expect(host.querySelector('.ox-map-overlay ox-test-part')?.textContent).toBe('zoom 12');
    expect(host.querySelector('canvas')?.getAttribute('aria-label')).toBe('Shops');
    expect(host.querySelector('.ox-map-canvas')?.getAttribute('data-x')).toBe('y');
  });

  it('fills its box, with the stylesheet of MapLibre on the page', async () => {
    await vi.waitFor(() => expect([...document.styleSheets].some((sheet) => sheet.href?.endsWith('maplibre-gl.css'))).toBe(true), 4000);
    const box = host.querySelector('ox-map')?.getBoundingClientRect();
    await vi.waitFor(() => expect(host.querySelector('canvas')?.getBoundingClientRect().height).toBeGreaterThan((box?.height ?? 0) - 4));
    expect(box?.height).toBeGreaterThan(100);
  });

  it('keeps what is drawn when the basemap changes, and takes it off with its part', async () => {
    fixture.componentInstance.basemap.set(style('second'));
    await vi.waitFor(() => expect(layers()).toEqual(['second', 'mine']), 4000);
    fixture.componentInstance.part.set(false);
    await vi.waitFor(() => expect(layers()).toEqual(['second']), 4000);
  });

  it('is settled once it rests', async () => {
    await vi.waitFor(() => expect(host.querySelector('ox-map')?.hasAttribute('data-map-settled')).toBe(true), 8000);
  });

  it('moves with the camera you set, and tells you where it went', async () => {
    fixture.componentInstance.camera.set({ center: [5, 52], zoom: 9 });
    await vi.waitFor(() => expect(ox().map()?.getZoom()).toBe(9));
    ox().map()?.jumpTo({ zoom: 10 });
    await vi.waitFor(() => expect(fixture.componentInstance.camera()?.zoom).toBe(10));
  });

  it('does not cut short a move that starts as another ends', async () => {
    const map = ox().map();
    map?.once('moveend', () => map.easeTo({ zoom: 11, duration: 300, essential: true }));
    map?.jumpTo({ zoom: 10 });
    await vi.waitFor(() => expect(map?.getZoom()).toBe(11), 4000);
    expect(fixture.componentInstance.camera()?.zoom).toBe(11);
  });

  it('says so when the basemap does not load, and keeps the data', async () => {
    fixture.componentInstance.basemap.set('/no-such-style.json');
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')?.textContent?.trim()).toBe('The basemap could not be loaded.'), 8000);
    expect(layers()).toContain('mine');
  });
});

it('compares cameras as far as one can see', () => {
  expect(roundView({ center: [4.1234567, 52], zoom: 10.123 })).toEqual({ center: [4.12346, 52], zoom: 10.12, bearing: 0, pitch: 0 });
  expect(sameView({ center: [4, 52], zoom: 10 }, { center: [4.000001, 52], zoom: 10.001, bearing: 0 })).toBe(true);
});
