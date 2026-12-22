import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type LngLat, circleRing } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapReach, OxMapReachLegendItem, type ReachRequest } from 'optimus-ext/map-reach';
import type { FeatureCollection } from 'geojson';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const SPEED: Record<string, number> = { foot: 80, bike: 250, car: 600 };

/** A made-up answer: circles around the start, as a routing service would return polygons. */
function answer(request: ReachRequest): FeatureCollection {
  const metresPerStep = request.unit === 'minutes' ? SPEED[request.mode] ?? 250 : 1;
  return {
    type: 'FeatureCollection',
    features: request.steps.map((step) => ({
      type: 'Feature',
      properties: { step },
      geometry: { type: 'Polygon', coordinates: [circleRing(request.origin, step * metresPerStep, 48).map((p): number[] => [p[0], p[1]])] },
    })),
  };
}

/** Stands in for the routing service: answers after a moment. */
function ask(request: ReachRequest, set: (areas: FeatureCollection) => void, loading: (on: boolean) => void): void {
  loading(true);
  setTimeout(() => {
    set(answer(request));
    loading(false);
  }, 600);
}

/**
 * Basic
 * Click the map to pick a start, choose how you travel and the steps; the question is reported as `onRequest` and you hand the answer back as `areas`. Drag the start to move it.
 */
@Component({
  selector: 'ox-demo-map-reach-basic',
  imports: [OxMap, OxMapReach],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.9, 52.37], zoom: 12 }" style="height: 26rem">
      <ox-map-reach oxCorner="top-left" [(origin)]="origin" [areas]="areas()" [loading]="loading()" (onRequest)="request($event)" />
    </ox-map>
  `,
})
export class MapReachBasicDemo {
  readonly basemap = STREETS;
  readonly origin = signal<LngLat | null>([4.9, 52.37]);
  readonly areas = signal<FeatureCollection | null>(null);
  readonly loading = signal(false);
  request(request: ReachRequest): void {
    ask(request, (areas) => this.areas.set(areas), (on) => this.loading.set(on));
  }
}

/**
 * Metres and the error state
 * Steps in metres instead of minutes, your own colours (tokens work), and `error` for an answer that failed.
 */
@Component({
  selector: 'ox-demo-map-reach-metres',
  imports: [Button, OxMap, OxMapReach],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.9, 52.37], zoom: 13 }" style="height: 26rem">
      <ox-map-reach
        oxCorner="top-left"
        unit="metres"
        mode="foot"
        [stepOptions]="[250, 500, 1000, 2000]"
        [steps]="[500, 1000]"
        [colors]="['var(--p-sky-500)', 'var(--p-indigo-500)']"
        [(origin)]="origin"
        [areas]="areas()"
        [loading]="loading()"
        [error]="failed()"
        (onRequest)="request($event)"
      />
    </ox-map>
    <p-button size="small" severity="secondary" label="Toggle the error" (onClick)="failed.set(!failed())" />
  `,
})
export class MapReachMetresDemo {
  readonly basemap = STREETS;
  readonly origin = signal<LngLat | null>([4.9, 52.37]);
  readonly areas = signal<FeatureCollection | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  request(request: ReachRequest): void {
    ask(request, (areas) => this.areas.set(areas), (on) => this.loading.set(on));
  }
}

/**
 * Template
 * Draw the legend entries yourself with `ng-template[oxMapReachLegendItem]`; with `controls` off only the areas and the start are drawn, and your own page holds the rest.
 */
@Component({
  selector: 'ox-demo-map-reach-template',
  imports: [OxMap, OxMapReach, OxMapReachLegendItem],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.9, 52.37], zoom: 12 }" style="height: 26rem">
      <ox-map-reach oxCorner="top-left" [(origin)]="origin" [areas]="areas()" [loading]="loading()" (onRequest)="request($event)">
        <ng-template oxMapReachLegendItem let-item>
          <strong [style.color]="item.color">&#9632;</strong>
          <span>Within {{ item.label }}</span>
        </ng-template>
      </ox-map-reach>
    </ox-map>
  `,
})
export class MapReachTemplateDemo {
  readonly basemap = STREETS;
  readonly origin = signal<LngLat | null>([4.9, 52.37]);
  readonly areas = signal<FeatureCollection | null>(null);
  readonly loading = signal(false);
  request(request: ReachRequest): void {
    ask(request, (areas) => this.areas.set(areas), (on) => this.loading.set(on));
  }
}
