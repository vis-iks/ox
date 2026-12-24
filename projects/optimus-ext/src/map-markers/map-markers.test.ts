import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMap } from 'optimus-ext/map';
import { MARKER_PIN_HALO, drawMarkerImage, markerImageId, parseMarkerImageId, registerMarkerGlyph } from 'optimus-ext/maplibre';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapMarker, OxMapMarkers } from './map-markers';
import { type MapMarkerItem, markerColorOf, markerFeatures, markerLayers } from './map-markers-model';

const ITEMS: readonly MapMarkerItem[] = [
  { id: 'a', position: [5, 52], label: 'Alpha', icon: 'pi-home', severity: 'danger' },
  { id: 'b', position: [5.0001, 52.0001], label: 'Beta', color: 'rgb(0, 128, 0)' },
  { id: 'c', position: [9, 54], label: 'Gamma', data: { n: 3 } },
];

describe('marker model', () => {
  it('takes the colour from the item, its severity, then the theme', () => {
    expect(markerColorOf({ color: 'red', severity: 'danger' })).toBe('red');
    expect(markerColorOf({ severity: 'warn' })).toContain('--p-oxmapmarkers-severity-warn-color');
    expect(markerColorOf({})).toBe('var(--p-primary-color)');
  });

  it('spells an image out in its id and reads it back', () => {
    const spec = { shape: 'pin', icon: 'pi-heart', text: '3', fill: 'rgb(1, 2, 3)', stroke: '#fff', ink: '#fff', halo: true } as const;
    expect(markerImageId(spec)).toBe('ox-marker|pin|pi-heart|3|rgb(1, 2, 3)|#fff|#fff|halo');
    expect(parseMarkerImageId(markerImageId(spec))).toEqual(spec);
    expect(parseMarkerImageId('stop-marker|a|b|c|d|e')).toBeNull();
    expect(MARKER_PIN_HALO).toBeGreaterThan(0);
  });

  it('gives each feature its id, name and one image per look', () => {
    const { features } = markerFeatures(ITEMS, { shape: 'disc', resolve: (css) => css });
    expect(features.map((f) => f.properties.id)).toEqual(['a', 'b', 'c']);
    expect(features[0].properties.image).toContain('pi-home');
    expect(features[2].properties.name).toBe('Gamma');
  });

  it('leaves the cluster layer out when clustering is off and the names out without a font', () => {
    const options = { shape: 'disc', fill: 'red', stroke: '#fff', ink: '#fff', ring: 'blue', label: null, cluster: false, selected: null, hovered: null } as const;
    expect(markerLayers('m', options).map((layer) => layer.id)).toEqual(['m-ring', 'm-points', 'm-selected']);
    const layers = markerLayers('m', { ...options, cluster: true });
    expect(layers.map((layer) => layer.id)).toEqual(['m-ring', 'm-clusters', 'm-points', 'm-selected']);
    expect((layers[2] as { layout: Record<string, unknown> }).layout['text-field']).toBe('');
  });

  it('draws an image for a registered icon and a plain disc for an unknown one', () => {
    registerMarkerGlyph('app-square', { fill: 'M4 4h16v16H4Z' });
    const draw = (icon: string) => drawMarkerImage({ shape: 'disc', icon, text: '', fill: '#ff0000', stroke: '#ffffff', ink: '#000000', halo: false });
    const withGlyph = draw('app-square');
    const plain = draw('nothing');
    expect(withGlyph?.data.some((value, i) => value !== plain?.data[i])).toBe(true);
  });
});

@Component({
  imports: [OxMap, OxMapMarkers, OxMapMarker],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [5, 52], zoom: 6 }" (onReady)="map = $event">
      <ox-map-markers layerId="pts" [items]="items" [(selectedId)]="selected" [cluster]="cluster()" (onSelect)="picked = $event" />
      <ox-map-marker [(position)]="spot" draggable [label]="name" (onDragEnd)="ended = $event"><b class="mine">{{ name }}</b></ox-map-marker>
    </ox-map>
  `,
})
class Host {
  items = ITEMS;
  name = 'Spot';
  readonly cluster = signal(true);
  readonly selected = signal<string | null>(null);
  readonly spot = signal<readonly [number, number]>([6, 52]);
  map: MapLibreMap | null = null;
  picked: MapMarkerItem | null = null;
  ended: readonly [number, number] | null = null;
}

describe('map markers', () => {
  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map?.getLayer('pts-points')).toBeTruthy(), 8000);
    return { fixture, host, map: host.map as MapLibreMap, element: fixture.nativeElement as HTMLElement };
  };

  it('draws the points and clusters in the markers slot, the names left out on a ground without glyphs', async () => {
    const { fixture, map } = await start();
    expect(map.getLayer('pts-clusters')).toBeTruthy();
    expect(map.getLayer('pts-ring')).toBeTruthy();
    expect(map.getLayoutProperty('pts-points', 'text-field')).toBe('');
    const order = map.getStyle().layers.map((layer) => layer.id).filter((id) => id.startsWith('pts'));
    expect(order).toEqual(['pts-ring', 'pts-clusters', 'pts-points', 'pts-selected']);
    await vi.waitFor(() => expect(map.queryRenderedFeatures(undefined, { layers: ['pts-clusters'] }).length).toBeGreaterThan(0), 8000);
    fixture.destroy();
  });

  it('selects a place by click and rings it', async () => {
    const { fixture, host, map } = await start();
    // Far from the other two, so it is not in a cluster.
    map.jumpTo({ center: [9, 54], zoom: 6 });
    await vi.waitFor(() => expect(map.queryRenderedFeatures(map.project([9, 54]), { layers: ['pts-points'] })).toHaveLength(1), 8000);
    const at = map.project([9, 54]);
    map.fire('click', { point: at, lngLat: map.unproject(at), originalEvent: new MouseEvent('click') });
    expect(host.selected()).toBe('c');
    expect(host.picked?.data).toEqual({ n: 3 });
    fixture.detectChanges();
    expect(map.getFilter('pts-ring')).toEqual(['in', ['get', 'id'], ['literal', ['c']]]);
    fixture.destroy();
  });

  it('lists the places in the page and selects from the list', async () => {
    const { fixture, host, element } = await start();
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('.ox-map-markers-item')];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(element.querySelector('.ox-map-markers-list')?.getAttribute('aria-label')).toBe('Places on the map');
    buttons[1].click();
    expect(host.selected()).toBe('b');
    fixture.detectChanges();
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    fixture.destroy();
  });

  it('removes its layers with it', async () => {
    const { fixture, map } = await start();
    fixture.destroy();
    expect(map.getLayer('pts-points')).toBeUndefined();
    expect(map.getSource('pts')).toBeUndefined();
  });
});

describe('map marker', () => {
  it('is an element of your own on the map, and moves with the arrow keys', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map?.getContainer().querySelector('.mine')).toBeTruthy(), 8000);
    const marker = host.map?.getContainer().querySelector<HTMLElement>('ox-map-marker') as HTMLElement;
    expect(marker.getAttribute('aria-label')).toBe('Spot');
    expect(marker.getAttribute('role')).toBe('button');
    expect(marker.classList.contains('ox-map-marker-draggable')).toBe(true);
    const before = host.spot();
    marker.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(host.spot()[0]).toBeGreaterThan(before[0]);
    expect(host.spot()[1]).toBeCloseTo(before[1], 4);
    expect(host.ended).toEqual(host.spot());
    fixture.destroy();
    expect(host.map?.getContainer().querySelector('ox-map-marker')).toBeNull();
  });
});
