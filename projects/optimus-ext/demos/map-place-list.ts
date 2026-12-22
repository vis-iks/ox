import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { LngLat, MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapPlaceList, OxMapPlaceListActions, OxMapPlaceListRow } from 'optimus-ext/map-place-list';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.8952, 52.3702], zoom: 13 } as const;
const PLACES: readonly MapPlace[] = [
  { id: 'dam', title: 'Dam Square', subtitle: 'Square · Centrum', icon: 'pi pi-star', position: [4.8932, 52.3731], href: '#dam' },
  { id: 'rijks', title: 'Rijksmuseum', subtitle: 'Museum · Oud-Zuid', icon: 'pi pi-building', position: [4.8852, 52.36], href: '#rijks' },
  { id: 'vondel', title: 'Vondelpark', subtitle: 'Park · Oud-West', icon: 'pi pi-sun', position: [4.8685, 52.3579], href: '#vondel' },
  { id: 'noord', title: 'NDSM Wharf', subtitle: 'Culture · Noord', icon: 'pi pi-palette', position: [4.8914, 52.4012], href: '#noord' },
  { id: 'schiphol', title: 'Schiphol Airport', subtitle: 'Airport · Haarlemmermeer', icon: 'pi pi-send', position: [4.7683, 52.3105], href: '#schiphol' },
];

/**
 * Basic
 * Places with their distance, nearest first. A place with an `href` is a real link: a plain click selects it, a click with Ctrl or Cmd opens the page.
 */
@Component({
  selector: 'ox-demo-map-place-list-basic',
  imports: [OxMapPlaceList],
  template: `<ox-map-place-list [places]="places" [from]="centre" [(selectedId)]="selected" />`,
})
export class MapPlaceListBasicDemo {
  readonly places = PLACES;
  readonly centre: LngLat = [4.8952, 52.3702];
  readonly selected = signal<string | null>(null);
}

/**
 * Beside a map
 * "Only in view" follows the map: pan or zoom and the list changes. The list and the map share `hoveredId` and `selectedId`.
 */
@Component({
  selector: 'ox-demo-map-place-list-map',
  imports: [OxMap, OxMapPlaceList],
  template: `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: 0.5rem">
      <ox-map-place-list [map]="map()" [places]="places" [onlyInView]="true" [(hoveredId)]="hovered" [(selectedId)]="selected" />
      <ox-map #host [basemap]="basemap" [camera]="camera" (onReady)="map.set(host.controller)" />
    </div>
    <p>Hovering {{ hovered() ?? 'nothing' }}, selected {{ selected() ?? 'nothing' }}</p>
  `,
})
export class MapPlaceListMapDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly places = PLACES;
  readonly map = signal<OxMap['controller'] | null>(null);
  readonly hovered = signal<string | null>(null);
  readonly selected = signal<string | null>(null);
}

/**
 * Template
 * `oxMapPlaceListRow` draws what is inside a row, `oxMapPlaceListActions` the buttons at its end.
 */
@Component({
  selector: 'ox-demo-map-place-list-template',
  imports: [Button, OxMapPlaceList, OxMapPlaceListRow, OxMapPlaceListActions],
  template: `
    <ox-map-place-list [places]="places" [showControls]="false">
      <ng-template oxMapPlaceListRow let-place><strong>{{ place.title }}</strong><small style="margin-inline-start: auto">{{ place.subtitle }}</small></ng-template>
      <ng-template oxMapPlaceListActions let-place><p-button size="small" severity="secondary" label="Save" (onClick)="saved.set(place.title)" /></ng-template>
    </ox-map-place-list>
    <p>{{ saved() ? 'Saved ' + saved() : 'Nothing saved' }}</p>
  `,
})
export class MapPlaceListTemplateDemo {
  readonly places = PLACES;
  readonly saved = signal('');
}
