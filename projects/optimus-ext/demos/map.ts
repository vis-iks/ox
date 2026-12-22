import { Component, signal } from '@angular/core';
import type { LngLat } from 'optimus-ext/geo';
import { type MapView, OxMap, OxMapNotice } from 'optimus-ext/map';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';

/**
 * Basic
 * A map on a style URL, opened on an area. Drag, zoom and the keyboard work; the theme draws the frame.
 */
@Component({
  selector: 'ox-demo-map-basic',
  imports: [OxMap],
  template: `<ox-map [basemap]="basemap" [bounds]="netherlands" />`,
})
export class MapBasicDemo {
  readonly basemap = STREETS;
  readonly netherlands: [LngLat, LngLat] = [
    [3.31, 50.75],
    [7.23, 53.56],
  ];
}

/**
 * Tile URLs
 * A basemap may also be tiles: one URL, or an array of servers with the same tiles. Use the object form to add the credit.
 */
@Component({
  selector: 'ox-demo-map-tiles',
  imports: [OxMap],
  template: `<ox-map [basemap]="{ tiles, attribution: '© OpenStreetMap contributors' }" [camera]="{ center: [4.9, 52.37], zoom: 11 }" />`,
})
export class MapTilesDemo {
  readonly tiles = ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png', 'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png'];
}

/**
 * Camera and clicks
 * `camera` is two-way: keep it in a signal or in the URL. `onMapClick` and `onMapContext` (right click, long press) tell where.
 */
@Component({
  selector: 'ox-demo-map-camera',
  imports: [OxMap],
  template: `
    <ox-map [basemap]="basemap" [(camera)]="camera" cursor="crosshair" (onMapClick)="at.set($event.position)" />
    <p>Zoom {{ camera()?.zoom }}, clicked {{ at()?.join(', ') ?? 'nothing yet' }}</p>
  `,
})
export class MapCameraDemo {
  readonly basemap = STREETS;
  readonly camera = signal<MapView | null>({ center: [5.12, 52.09], zoom: 12 });
  readonly at = signal<LngLat | null>(null);
}

/**
 * Template
 * Put anything in a corner with `oxCorner`, and draw the notice of a basemap that does not load with `oxMapNotice`.
 */
@Component({
  selector: 'ox-demo-map-template',
  imports: [OxMap, OxMapNotice],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.48, 51.92], zoom: 11 }" flush style="height: 18rem">
      <strong oxCorner="top-left">Rotterdam</strong>
      <ng-template oxMapNotice let-notice><em>{{ notice.text }}</em></ng-template>
    </ox-map>
  `,
})
export class MapTemplateDemo {
  readonly basemap = STREETS;
}
