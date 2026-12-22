import { Component, signal } from '@angular/core';
import { OxMap } from 'optimus-ext/map';
import { OxMapGeojson, OxMapHeatmap, OxMapLayer, OxMapTiles } from 'optimus-ext/map-layers';
import type { FeatureCollection } from 'geojson';

const CAMERA = { center: [5.1, 52.1], zoom: 8 } as const;
const AREAS: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', id: 'west', properties: { name: 'West' }, geometry: { type: 'Polygon', coordinates: [[[4.3, 51.9], [4.9, 51.9], [4.9, 52.4], [4.3, 52.4], [4.3, 51.9]]] } },
    { type: 'Feature', id: 'east', properties: { name: 'East', color: 'orange' }, geometry: { type: 'Polygon', coordinates: [[[5.1, 51.9], [5.8, 51.9], [5.8, 52.4], [5.1, 52.4], [5.1, 51.9]]] } },
  ],
};
const POINTS: FeatureCollection = {
  type: 'FeatureCollection',
  features: Array.from({ length: 60 }, (_, i) => ({
    type: 'Feature' as const,
    properties: { count: (i % 5) + 1 },
    geometry: { type: 'Point' as const, coordinates: [5.1 + Math.sin(i * 2.4) * (i / 120), 52.1 + Math.cos(i * 2.4) * (i / 200)] },
  })),
};

/**
 * GeoJSON
 * Areas, lines and points from one source. A feature's own `color` wins, and a click selects it.
 */
@Component({
  selector: 'ox-demo-map-layers-geojson',
  imports: [OxMap, OxMapGeojson],
  template: `
    <ox-map [camera]="camera">
      <ox-map-geojson [data]="areas" idProperty="name" [selectedId]="selected()" (onFeatureClick)="selected.set($event.feature.id ?? null)" />
    </ox-map>
  `,
})
export class MapLayersGeojsonDemo {
  readonly camera = CAMERA;
  readonly areas = AREAS;
  readonly selected = signal<string | number | null>(null);
}

/**
 * Tiles over the basemap
 * `tiles` is one URL or an array of servers with the same tiles. Every further layer is one more `ox-map-tiles`.
 */
@Component({
  selector: 'ox-demo-map-layers-tiles',
  imports: [OxMap, OxMapTiles],
  template: `
    <ox-map basemap="https://tiles.openfreemap.org/styles/liberty" [camera]="camera">
      <ox-map-tiles [tiles]="tiles" [opacity]="0.5" attribution="© OpenStreetMap contributors" />
    </ox-map>
  `,
})
export class MapLayersTilesDemo {
  readonly camera = CAMERA;
  readonly tiles = ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png', 'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png'];
}

/**
 * Heatmap
 * Where points are dense. `weight` names the property that says how much a point counts.
 */
@Component({
  selector: 'ox-demo-map-layers-heatmap',
  imports: [OxMap, OxMapHeatmap],
  template: `<ox-map [camera]="camera"><ox-map-heatmap [data]="points" weight="count" [radius]="30" /></ox-map>`,
})
export class MapLayersHeatmapDemo {
  readonly camera = CAMERA;
  readonly points = POINTS;
}

/**
 * Your own layer
 * Any layer of MapLibre's style specification, with the theme's colours and a fixed place among the others.
 */
@Component({
  selector: 'ox-demo-map-layers-own',
  imports: [OxMap, OxMapLayer],
  template: `<ox-map [camera]="camera"><ox-map-layer [source]="source" [layer]="layer" slot="lines" /></ox-map>`,
})
export class MapLayersOwnDemo {
  readonly camera = CAMERA;
  readonly source = { type: 'geojson' as const, data: AREAS };
  readonly layer = { id: 'borders', type: 'line' as const, paint: { 'line-color': 'var(--p-primary-color)', 'line-width': 3, 'line-dasharray': [2, 1] } };
}
