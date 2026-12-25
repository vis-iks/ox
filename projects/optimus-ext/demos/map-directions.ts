import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import {
  type DirectionsRequest,
  type DirectionsRoute,
  type DirectionsState,
  type DirectionsStop,
  OxMapDirections,
  OxMapDirectionsDeparture,
  OxMapDirectionsStop,
} from 'optimus-ext/map-directions';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const TRIP: readonly DirectionsStop[] = [
  { id: 'a', name: 'Amsterdam Centraal', position: [4.9003, 52.3791] },
  { id: 'b', name: 'Utrecht Centraal', position: [5.1105, 52.0894] },
];

/** Answers a request after a short wait with two alternatives; the same answer for every mode. */
function answer(request: DirectionsRequest): readonly DirectionsRoute[] {
  const factor = { car: 1, bike: 3, foot: 9, transit: 1.4 }[request.mode] ?? 1;
  return [
    {
      id: 'fast',
      duration: 2700 * factor,
      distance: 48000,
      summary: 'via A2',
      tag: 'Fastest',
      steps: [
        { id: '1', instruction: 'Head south on Stationsplein', distance: 300, icon: 'pi pi-arrow-down', position: [4.9003, 52.3775] },
        { id: '2', instruction: 'Turn left onto Prins Hendrikkade', distance: 1200, icon: 'pi pi-arrow-left', position: [4.9055, 52.3745] },
        { id: '3', instruction: 'Take the A2 towards Utrecht', distance: 38000, icon: 'pi pi-arrow-up-right', position: [4.95, 52.25] },
        { id: '4', instruction: 'You have arrived at Utrecht Centraal', icon: 'pi pi-map-marker', position: [5.1105, 52.0894] },
      ],
    },
    { id: 'alt', duration: 3300 * factor, distance: 52000, summary: 'via A12' },
  ];
}

/**
 * Basic
 * A trip planner that asks nothing itself: `onRequest` says when a route is wanted, the page answers with `routes` and a `state`. Change the mode, add a stop, or set a time to ask again.
 */
@Component({
  selector: 'ox-demo-map-directions-basic',
  imports: [OxMapDirections],
  template: `
    <ox-map-directions
      style="max-width: 24rem"
      [(stops)]="stops"
      [(mode)]="mode"
      [(selectedId)]="selected"
      [routes]="routes()"
      [state]="state()"
      (onRequest)="ask($event)"
    />
  `,
})
export class MapDirectionsBasicDemo {
  readonly stops = signal<readonly DirectionsStop[]>(TRIP);
  readonly mode = signal('car');
  readonly selected = signal<string | null>(null);
  readonly routes = signal<readonly DirectionsRoute[]>([]);
  readonly state = signal<DirectionsState>('idle');
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  ask(request: DirectionsRequest): void {
    clearTimeout(this.timer());
    this.state.set('loading');
    this.timer.set(setTimeout(() => {
      this.routes.set(answer(request));
      this.selected.set(null);
      this.state.set('ready');
    }, 600));
  }
}

/**
 * On a map
 * Inside `ox-map` a picked step flies the map there. The panel sits over the map; drawing the route itself is the map's job.
 */
@Component({
  selector: 'ox-demo-map-directions-map',
  imports: [OxMap, OxMapDirections],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [5.0, 52.23], zoom: 9 }" style="height: 28rem">
      <ox-map-directions
        oxCorner="top-left"
        [stops]="stops"
        [routes]="routes"
        state="ready"
        [autoRequest]="false"
      />
    </ox-map>
  `,
})
export class MapDirectionsMapDemo {
  readonly basemap = STREETS;
  readonly stops = TRIP;
  readonly routes = answer({ stops: TRIP, mode: 'car', departAt: null, arriveBy: false });
}

/**
 * Template
 * `oxMapDirectionsStop` puts your own field in each stop, and `oxMapDirectionsDeparture` replaces the time row.
 */
@Component({
  selector: 'ox-demo-map-directions-template',
  imports: [Button, OxMapDirections, OxMapDirectionsStop, OxMapDirectionsDeparture],
  template: `
    <ox-map-directions style="max-width: 24rem" [(stops)]="stops" [routes]="[]" state="idle" [autoRequest]="false">
      <ng-template oxMapDirectionsStop let-stop let-index="index">
        <div style="display: flex; gap: 0.5rem"><strong>{{ index + 1 }}</strong><span>{{ stop.name || 'Anywhere' }}</span></div>
      </ng-template>
      <ng-template oxMapDirectionsDeparture let-departAt let-set="set">
        <p-button size="small" severity="secondary" label="Now" (onClick)="set(null, false)" />
        <p-button size="small" severity="secondary" label="There by Thursday 08:00" (onClick)="set('2026-12-24T08:00', true)" />
      </ng-template>
    </ox-map-directions>
  `,
})
export class MapDirectionsTemplateDemo {
  readonly stops = signal<readonly DirectionsStop[]>(TRIP);
}
