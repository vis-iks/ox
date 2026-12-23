import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import { type GotoPlace, type GotoTarget, type MapGo, OxMapGoto, OxMapGotoPlace } from 'optimus-ext/map-goto';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [5.3, 52.1], zoom: 7 } as const;
const PLACES: GotoPlace[] = [
  { id: 'ams', label: 'Amsterdam', detail: 'North Holland', target: { position: [4.9, 52.37] } },
  { id: 'rtm', label: 'Rotterdam', detail: 'South Holland', target: { position: [4.48, 51.92] } },
  { id: 'utr', label: 'Utrecht', detail: 'Province of Utrecht', target: { box: [[5.0, 52.05], [5.2, 52.15]] } },
  { id: 'gro', label: 'Groningen', detail: 'Groningen', target: { position: [6.57, 53.22], zoom: 13 } },
  { id: 'mae', label: 'Maastricht', detail: 'Limburg', target: { position: [5.69, 50.85] } },
];

/**
 * Basic
 * Type coordinates: `52.37, 4.89`, `52°22′ N 4°53′ E`, `4.89 E 52.37 N`. Text that is not a position says why.
 */
@Component({
  selector: 'ox-demo-map-goto-basic',
  imports: [OxMap, OxMapGoto],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-goto oxCorner="top-left" />
    </ox-map>
  `,
})
export class MapGotoBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
}

/**
 * Places and target
 * Give `places` to find by name (arrow keys and Enter pick one), set `target` to send the map from your own code, and `inset` keeps the place clear of a panel. `onGo` says where it went.
 */
@Component({
  selector: 'ox-demo-map-goto-places',
  imports: [Button, OxMap, OxMapGoto],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-goto oxCorner="top-left" [places]="places" [target]="target()" [inset]="inset" (onGo)="last.set($event)" />
    </ox-map>
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.75rem">
      <p-button size="small" severity="secondary" label="Rotterdam" (onClick)="target.set({ position: [4.48, 51.92], zoom: 11 })" />
      <p-button size="small" severity="secondary" label="Whole country" (onClick)="target.set({ box: [[3.3, 50.7], [7.2, 53.6]] })" />
      <span>Last go: {{ last()?.kind ?? 'none' }} {{ last()?.text }}</span>
    </div>
  `,
})
export class MapGotoPlacesDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly places = PLACES;
  readonly target = signal<GotoTarget | null>(null);
  readonly inset = { left: 240, right: 0, top: 0, bottom: 0 };
  readonly last = signal<MapGo | null>(null);
}

/**
 * Template
 * `oxMapGotoPlace` draws each place of the list; the option keeps its role, state and keys.
 */
@Component({
  selector: 'ox-demo-map-goto-template',
  imports: [OxMap, OxMapGoto, OxMapGotoPlace],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-goto oxCorner="top-left" [places]="places">
        <ng-template oxMapGotoPlace let-view>
          <span><b>{{ view.place.label }}</b> <small>{{ view.place.detail }}</small></span>
        </ng-template>
      </ox-map-goto>
    </ox-map>
  `,
})
export class MapGotoTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly places = PLACES;
}
