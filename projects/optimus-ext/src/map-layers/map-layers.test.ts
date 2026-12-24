import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Feature } from 'geojson';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap, RasterTileSource } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapGeojson, OxMapHeatmap, OxMapLayer, OxMapTiles } from './map-layers';
import { tokenColors } from './map-layers-model';

const AREA: Feature = { type: 'Feature', id: 7, properties: {}, geometry: { type: 'Polygon', coordinates: [[[4, 51], [6, 51], [6, 53], [4, 53], [4, 51]]] } };
const TILE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==#{z}/{x}/{y}';

@Component({
  imports: [OxMap, OxMapTiles, OxMapGeojson, OxMapHeatmap, OxMapLayer],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [5, 52], zoom: 7 }" (onReady)="map = $event">
      <ox-map-geojson layerId="area" [data]="area" [color]="color()" [opacity]="opacity()" [selectedId]="7" (onFeatureClick)="clicked = $event.feature.id" />
      <ox-map-heatmap layerId="heat" [data]="area" />
      @if (tiles(); as urls) {
        <ox-map-tiles layerId="photo" [tiles]="urls" [opacity]="opacity()" />
      }
      <ox-map-layer [source]="{ type: 'geojson', data: area }" [layer]="{ id: 'own', type: 'line', paint: { 'line-color': 'var(--mine)' } }" />
    </ox-map>
  `,
})
class Host {
  readonly area = AREA;
  readonly color = signal('rgb(255, 0, 0)');
  readonly opacity = signal(0.5);
  readonly tiles = signal<string | readonly string[] | null>([TILE, `${TILE}b`]);
  map: MapLibreMap | null = null;
  clicked: unknown = null;
}

describe('tokenColors', () => {
  it('puts the colour in place of a token, once per token, and leaves other data alone', () => {
    const feature = (color?: string) => ({ type: 'Feature' as const, properties: { color, name: 'x' }, geometry: { type: 'Point' as const, coordinates: [0, 0] } });
    const resolve = vi.fn(() => 'rgb(1, 2, 3)');
    const plain = { type: 'FeatureCollection' as const, features: [feature('#fff'), feature()] };
    expect(tokenColors(plain, resolve)).toBe(plain);
    expect(tokenColors('https://example.com/a.json', resolve)).toBe('https://example.com/a.json');
    const drawn = tokenColors({ type: 'FeatureCollection', features: [feature('var(--p-red-500)'), feature('#fff'), feature('var(--p-red-500)')] }, resolve) as typeof plain;
    expect(drawn.features.map((own) => own.properties.color)).toEqual(['rgb(1, 2, 3)', '#fff', 'rgb(1, 2, 3)']);
    expect(resolve).toHaveBeenCalledTimes(1);
  });
});

describe('map layers', () => {
  const start = async () => {
    document.documentElement.style.setProperty('--mine', 'rgb(1, 2, 3)');
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map?.getLayer('own')).toBeTruthy(), 8000);
    return { fixture, host, map: host.map as MapLibreMap };
  };

  it('draws each in its slot whatever order they are written in, with theme colours resolved', async () => {
    const { fixture, map } = await start();
    const order = map.getStyle().layers.map((layer) => layer.id).filter((id) => !id.startsWith('ox-'));
    expect(order).toEqual(['heat', 'photo', 'area-fill', 'area-line', 'area-point', 'own']);
    expect(map.getPaintProperty('own', 'line-color')).toBe('rgba(1, 2, 3, 1)');
    await vi.waitFor(() => expect((map.getSource('photo') as RasterTileSource).tiles).toEqual([TILE, `${TILE}b`]));
    fixture.destroy();
  });

  it('updates in place and goes with its element', async () => {
    const { fixture, host, map } = await start();
    host.color.set('rgb(0, 0, 255)');
    host.opacity.set(0.25);
    await vi.waitFor(() => expect(map.getPaintProperty('area-line', 'line-color')).toEqual(['coalesce', ['get', 'color'], 'rgb(0, 0, 255)']));
    expect(map.getPaintProperty('photo', 'raster-opacity')).toBe(0.25);
    expect(map.getPaintProperty('area-line', 'line-opacity')).toBe(0.25);
    host.tiles.set(null);
    await vi.waitFor(() => expect(map.getSource('photo')).toBeUndefined());
    fixture.destroy();
  });

  it('reports a click on a feature', async () => {
    const { fixture, host, map } = await start();
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([5, 52]), { layers: ['area-fill'] })).toHaveLength(1), 8000);
    const at = map.project([5, 52]);
    map.fire('click', { point: at, lngLat: map.unproject(at), originalEvent: new MouseEvent('click') });
    expect(host.clicked).toBe(7);
    expect(map.getFeatureState({ source: 'area', id: 7 })).toEqual({ selected: true });
    fixture.destroy();
  });
});
