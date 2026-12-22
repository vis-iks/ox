import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Slider } from '@openng/optimus-ui/slider';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { type MapRouteItem, type MapRouteLeg, type MapRouteStop, OxMapRoute, OxMapRouteEntry, OxMapRouteStop } from 'optimus-ext/map-route';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const BOUNDS: [LngLat, LngLat] = [
  [4.8, 52.05],
  [5.2, 52.42],
];
/** Two ways from Amsterdam to Utrecht, as the line a router would give. */
const ROUTES: readonly MapRouteItem[] = [
  {
    id: 'fast',
    label: 'Fastest',
    path: [[4.9, 52.37], [4.93, 52.33], [4.96, 52.29], [4.98, 52.25], [5.0, 52.2], [5.05, 52.15], [5.1, 52.09]],
  },
  {
    id: 'scenic',
    label: 'Scenic',
    path: [[4.9, 52.37], [4.86, 52.32], [4.9, 52.26], [4.95, 52.2], [5.02, 52.17], [5.08, 52.12], [5.1, 52.09]],
  },
];
const STOPS: readonly MapRouteStop[] = [
  { id: 'start', label: 'Amsterdam', position: [4.9, 52.37] },
  { id: 'coffee', label: 'Coffee stop', position: [4.98, 52.25] },
  { id: 'end', label: 'Utrecht', position: [5.1, 52.09], icon: 'pi-flag' },
];

/**
 * Basic
 * The chosen route with an edge, the alternative beside it, numbered stops and arrows. Click the grey one to choose it; `selectedId` is two-way.
 */
@Component({
  selector: 'ox-demo-map-route-basic',
  imports: [OxMap, OxMapRoute],
  template: `
    <ox-map [basemap]="basemap" [bounds]="bounds">
      <ox-map-route [routes]="routes" [stops]="stops" [(selectedId)]="chosen" />
    </ox-map>
    <p>Chosen: {{ chosen() ?? 'the first' }}</p>
  `,
})
export class MapRouteBasicDemo {
  readonly basemap = STREETS;
  readonly bounds = BOUNDS;
  readonly routes = ROUTES;
  readonly stops = STOPS;
  readonly chosen = signal<string | null>(null);
}

/**
 * Progress and legs
 * `progress` draws what is done paler, as a share of the route or in metres (`progressUnit`). The pointer over the stretch between two stops highlights that leg and `onLegHover` tells which.
 */
@Component({
  selector: 'ox-demo-map-route-progress',
  imports: [Slider, FormsModule, OxMap, OxMapRoute],
  template: `
    <ox-map [basemap]="basemap" [bounds]="bounds">
      <ox-map-route [routes]="routes" [stops]="stops" [progress]="done()" (onLegHover)="leg.set($event)" />
    </ox-map>
    <p>Done</p>
    <p-slider [min]="0" [max]="1" [step]="0.01" [(ngModel)]="done" ariaLabel="Done" [style]="{ maxWidth: '16rem' }" />
    <p>{{ leg() ? leg()!.from.label + ' to ' + leg()!.to.label + ', ' + (leg()!.distance / 1000).toFixed(1) + ' km' : 'Hover a leg' }}</p>
  `,
})
export class MapRouteProgressDemo {
  readonly basemap = STREETS;
  readonly bounds = BOUNDS;
  readonly routes = [ROUTES[0]];
  readonly stops = STOPS;
  readonly done = signal(0.4);
  readonly leg = signal<MapRouteLeg | null>(null);
}

/**
 * Pull the stops
 * With `draggableStops` a stop is pulled to another place (or moved with the arrow keys in the list the page keeps). The page routes again; here the stop just moves.
 */
@Component({
  selector: 'ox-demo-map-route-drag',
  imports: [OxMap, OxMapRoute],
  template: `
    <ox-map [basemap]="basemap" [bounds]="bounds">
      <ox-map-route [routes]="routes" [stops]="stops()" draggableStops [arrows]="false" (onStopMove)="move($event.stop.id, $event.position)" />
    </ox-map>
  `,
})
export class MapRouteDragDemo {
  readonly basemap = STREETS;
  readonly bounds = BOUNDS;
  readonly routes = [ROUTES[0]];
  readonly stops = signal<readonly MapRouteStop[]>(STOPS);

  protected move(id: string, position: LngLat): void {
    this.stops.update((stops) => stops.map((stop) => (stop.id === id ? { ...stop, position } : stop)));
  }
}

/**
 * Template
 * `oxMapRouteEntry` draws each route's entry in the list that stands for the canvas, `oxMapRouteStop` each stop's.
 */
@Component({
  selector: 'ox-demo-map-route-template',
  imports: [OxMap, OxMapRoute, OxMapRouteEntry, OxMapRouteStop],
  template: `
    <ox-map [bounds]="bounds">
      <ox-map-route [routes]="routes" [stops]="stops">
        <ng-template oxMapRouteEntry let-route let-name="name" let-distance="distance" let-selected="selected">{{ selected ? '● ' : '' }}{{ name }}: {{ (distance / 1000).toFixed(1) }} km</ng-template>
        <ng-template oxMapRouteStop let-index="index" let-name="name">{{ index + 1 }}. {{ name }}</ng-template>
      </ox-map-route>
    </ox-map>
  `,
})
export class MapRouteTemplateDemo {
  readonly bounds = BOUNDS;
  readonly routes = ROUTES;
  readonly stops = STOPS;
}
