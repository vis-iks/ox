import { Component, computed, signal } from '@angular/core';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapFilter, OxMapFilterChip, type MapFilterFacet } from 'optimus-ext/map-filter';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import type { FeatureCollection } from 'geojson';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.8952, 52.3702], zoom: 13 } as const;
const PLACES: readonly MapPlace<{ open: boolean }>[] = [
  { id: '1', title: 'Café Central', category: 'Cafés', icon: 'pi pi-heart', position: [4.8932, 52.3731], data: { open: true } },
  { id: '2', title: 'De Koffieschenkerij', category: 'Cafés', position: [4.8975, 52.3689], data: { open: false } },
  { id: '3', title: 'Bakkerij Noord', category: 'Bakeries', icon: 'pi pi-star', position: [4.9012, 52.3745], data: { open: true } },
  { id: '4', title: 'Museumcafé', category: 'Cafés', position: [4.8852, 52.36], data: { open: true } },
  { id: '5', title: 'Park Kiosk', category: 'Kiosks', icon: 'pi pi-sun', position: [4.8685, 52.3579], data: { open: true } },
  { id: '6', title: 'Havenbakker', category: 'Bakeries', position: [4.9302, 52.3902], data: { open: false } },
];
const OPEN: MapFilterFacet<{ open: boolean }> = { key: 'open', label: 'Open now', value: (place) => (place.data?.open ? 'Open' : 'Closed') };

/**
 * Basic
 * Without a map: chips from the categories of the places, and "Showing x of y". Everything is in view here, so only the filter changes the numbers.
 */
@Component({
  selector: 'ox-demo-map-filter-basic',
  imports: [OxMapFilter],
  template: `<ox-map-filter [places]="places" [(selected)]="selected" />`,
})
export class MapFilterBasicDemo {
  readonly places = PLACES;
  readonly selected = signal<readonly string[]>([]);
}

/**
 * On a map
 * Inside `ox-map` the counts follow what is in view: pan away and the chips and the pill change. The panel behind Filters is `ox-facets`; the page reads `onFilter` to draw only the places that pass.
 */
@Component({
  selector: 'ox-demo-map-filter-map',
  imports: [OxMap, OxMapFilter, OxMapGeojson],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-geojson [data]="data()" />
      <ox-map-filter oxCorner="top-left" [places]="places" [facets]="facets" (onFilter)="shown.set($event.places)" />
    </ox-map>
  `,
})
export class MapFilterMapDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly places = PLACES;
  readonly facets = [OPEN];
  readonly shown = signal<readonly MapPlace[]>(PLACES);
  readonly data = computed<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: this.shown().map((place) => ({ type: 'Feature', id: place.id, properties: { name: place.title }, geometry: { type: 'Point', coordinates: [...place.position] } })),
  }));
}

/**
 * Template
 * `oxMapFilterChip` draws a chip's inside; the button and its pressed state stay. `categories` gives the chips yourself: a label in words, an icon, a colour.
 */
@Component({
  selector: 'ox-demo-map-filter-template',
  imports: [OxMapFilter, OxMapFilterChip],
  template: `
    <ox-map-filter [places]="places" [categories]="categories" [showSummary]="false">
      <ng-template oxMapFilterChip let-chip>{{ chip.label }} ({{ chip.inView }})</ng-template>
    </ox-map-filter>
  `,
})
export class MapFilterTemplateDemo {
  readonly places = PLACES;
  readonly categories = [
    { id: 'Cafés', label: 'Coffee' },
    { id: 'Bakeries', label: 'Bread' },
    { id: 'Kiosks', label: 'Snacks' },
  ];
}
