import { Component, signal } from '@angular/core';
import { OxMap } from 'optimus-ext/map';
import { type MapLegendEntry, type MapLegendGroup, OxMapLegend, OxMapLegendEntry, OxMapLegendSwatch } from 'optimus-ext/map-legend';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import type { FeatureCollection } from 'geojson';

const CAMERA = { center: [5.1, 52.1], zoom: 8 } as const;
const AREAS: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', id: 'a', properties: {}, geometry: { type: 'Polygon', coordinates: [[[4.3, 51.9], [4.9, 51.9], [4.9, 52.4], [4.3, 52.4], [4.3, 51.9]]] } },
    { type: 'Feature', id: 'b', properties: { color: 'orange' }, geometry: { type: 'Polygon', coordinates: [[[5.1, 51.9], [5.8, 51.9], [5.8, 52.4], [5.1, 52.4], [5.1, 51.9]]] } },
  ],
};
const ENTRIES: readonly MapLegendEntry[] = [
  { id: 'stops', label: 'Stops', symbol: 'icon', icon: 'pi-flag', color: 'var(--p-teal-500)' },
  { id: 'rail', label: 'Railway', symbol: 'line', color: 'var(--p-blue-500)' },
  { id: 'ferry', label: 'Ferry', symbol: 'dashed', color: 'var(--p-blue-500)' },
  { id: 'zone', label: 'Low-emission zone', symbol: 'hatched', color: 'var(--p-orange-500)' },
];
const GROUPS: readonly MapLegendGroup[] = [
  { id: 'features', title: 'Features', entries: ENTRIES },
  {
    id: 'values',
    title: 'Values',
    entries: [
      { kind: 'scale', id: 'time', label: 'Travel time (min)', mode: 'steps', colors: ['var(--p-green-500)', 'var(--p-yellow-400)', 'var(--p-orange-500)', 'var(--p-red-500)'], labels: ['5', '15', '30', '60'] },
      { kind: 'scale', id: 'density', label: 'Density', colors: ['var(--p-sky-200)', 'var(--p-indigo-500)', 'var(--p-purple-800)'], labels: ['low', 'high'] },
      { kind: 'sizes', id: 'visitors', label: 'Visitors', sizes: [{ size: 8, label: '10' }, { size: 16, label: '1k' }, { size: 26, label: '100k' }], color: 'var(--p-teal-500)' },
    ],
  },
];

/**
 * Basic
 * Symbols with their names; a line, a dashed line, an area and an icon tell layers apart by shape, not only colour. Put it in a corner of the map.
 */
@Component({
  selector: 'ox-demo-map-legend-basic',
  imports: [OxMap, OxMapLegend],
  template: `
    <ox-map [camera]="camera">
      <ox-map-legend oxCorner="bottom-left" title="Legend" [entries]="entries" />
    </ox-map>
  `,
})
export class MapLegendBasicDemo {
  readonly camera = CAMERA;
  readonly entries = ENTRIES;
}

/**
 * Groups, scales and sizes
 * Colour scales in steps or as a gradient, and sizes, in groups that fold away by their titles. `collapsible` folds the whole legend.
 */
@Component({
  selector: 'ox-demo-map-legend-groups',
  imports: [OxMap, OxMapLegend],
  template: `
    <ox-map [camera]="camera">
      <ox-map-legend oxCorner="top-right" title="Legend" collapsible [groups]="groups" />
    </ox-map>
  `,
})
export class MapLegendGroupsDemo {
  readonly camera = CAMERA;
  readonly groups = GROUPS;
}

/**
 * Switchable
 * A `switchable` entry is a button that shows or hides what it explains. `hidden` lists the ids switched off, two-way; the page hides those layers.
 */
@Component({
  selector: 'ox-demo-map-legend-switch',
  imports: [OxMap, OxMapLegend, OxMapGeojson],
  template: `
    <ox-map [camera]="camera">
      @if (!hidden().includes('west')) {
        <ox-map-geojson layerId="west" [data]="west" color="var(--p-blue-500)" />
      }
      @if (!hidden().includes('east')) {
        <ox-map-geojson layerId="east" [data]="east" color="var(--p-orange-500)" />
      }
      <ox-map-legend oxCorner="bottom-left" [entries]="entries" [(hidden)]="hidden" />
    </ox-map>
  `,
})
export class MapLegendSwitchDemo {
  readonly camera = CAMERA;
  readonly west: FeatureCollection = { type: 'FeatureCollection', features: [AREAS.features[0]] };
  readonly east: FeatureCollection = { type: 'FeatureCollection', features: [AREAS.features[1]] };
  readonly entries: readonly MapLegendEntry[] = [
    { id: 'west', label: 'West', symbol: 'area', color: 'var(--p-blue-500)', switchable: true },
    { id: 'east', label: 'East', symbol: 'area', color: 'var(--p-orange-500)', switchable: true },
  ];
  readonly hidden = signal<readonly string[]>([]);
}

/**
 * Template
 * `oxMapLegendEntry` draws a whole entry, `oxMapLegendSymbol` only its symbol. `ox-map-legend-swatch` alone draws one symbol, for a legend of your own.
 */
@Component({
  selector: 'ox-demo-map-legend-template',
  imports: [OxMap, OxMapLegend, OxMapLegendEntry, OxMapLegendSwatch],
  template: `
    <ox-map [camera]="camera">
      <ox-map-legend oxCorner="bottom-left" [entries]="entries">
        <ng-template oxMapLegendEntry let-entry><ox-map-legend-swatch [symbol]="$any(entry).symbol" color="var(--p-pink-500)"><strong>{{ entry.label }}</strong></ox-map-legend-swatch></ng-template>
      </ox-map-legend>
    </ox-map>
  `,
})
export class MapLegendTemplateDemo {
  readonly camera = CAMERA;
  readonly entries = ENTRIES.slice(1);
}
