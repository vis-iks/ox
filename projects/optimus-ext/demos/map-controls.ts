import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { type LngLat, type MapController } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapControls, OxMapControlsExtra, OxMapControlsIcon, OxMapCoordinates, OxMapScale } from 'optimus-ext/map-controls';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const AMSTERDAM = { center: [4.9, 52.37], zoom: 11 } as const;

/**
 * Basic
 * Put the controls in a corner of the map. Zoom, the compass, my location and full screen need no input; the scale and the readout go in the corners they belong in.
 */
@Component({
  selector: 'ox-demo-map-controls-basic',
  imports: [OxMap, OxMapControls, OxMapScale, OxMapCoordinates],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-controls oxCorner="top-right" />
      <ox-map-scale oxCorner="bottom-left" />
      <ox-map-coordinates oxCorner="bottom-right" />
    </ox-map>
  `,
})
export class MapControlsBasicDemo {
  readonly basemap = STREETS;
  readonly camera = AMSTERDAM;
}

/**
 * Choose what shows
 * Each button can be switched off, the group can lie down, and the scale can show metres, feet or both. The readout writes degrees as decimals, as minutes and seconds, or by your own function.
 */
@Component({
  selector: 'ox-demo-map-controls-options',
  imports: [OxMap, OxMapControls, OxMapScale, OxMapCoordinates],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-controls oxCorner="top-left" orientation="horizontal" [compass]="false" [locate]="false" [fullscreen]="false" />
      <ox-map-scale oxCorner="bottom-left" units="both" [maxWidth]="120" />
      <ox-map-coordinates oxCorner="bottom-right" [format]="rounded" [showZoom]="false" />
    </ox-map>
  `,
})
export class MapControlsOptionsDemo {
  readonly basemap = STREETS;
  readonly camera = AMSTERDAM;
  /** A function of your own: a grid, a plus code, a unit this kit has not heard of. */
  readonly rounded = (position: LngLat): string => `${position[1].toFixed(2)} / ${position[0].toFixed(2)}`;
}

/**
 * Template
 * `oxMapControlsIcon` draws the icon of every button, `oxMapControlsExtra` adds a group of your own buttons that gets the map to move.
 */
@Component({
  selector: 'ox-demo-map-controls-template',
  imports: [OxMap, OxMapControls, OxMapControlsIcon, OxMapControlsExtra, ButtonModule],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-controls oxCorner="top-right" [locate]="false" [fullscreen]="false">
        <ng-template oxMapControlsIcon let-view>
          <b aria-hidden="true">{{ view.key === 'zoomIn' ? '+' : view.key === 'zoomOut' ? '−' : '↑' }}</b>
        </ng-template>
        <ng-template oxMapControlsExtra let-map>
          <p-button type="button" severity="secondary" [text]="true" label="Home" size="small" (onClick)="home(map)" />
        </ng-template>
      </ox-map-controls>
    </ox-map>
    <p>{{ moves() }} trips home</p>
  `,
})
export class MapControlsTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = AMSTERDAM;
  readonly moves = signal(0);
  home(map: MapController): void {
    this.moves.update((n) => n + 1);
    map.flyTo([4.9, 52.37], 11);
  }
}
