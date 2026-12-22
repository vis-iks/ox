import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { type MapMarkerItem, OxMapMarker, OxMapMarkerContent, OxMapMarkers, OxMapMarkersItem } from 'optimus-ext/map-markers';
import { registerMarkerGlyph } from 'optimus-ext/maplibre';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 11 } as const;
const PLACES: readonly MapMarkerItem[] = [
  { id: 'museum', position: [4.8852, 52.3600], label: 'Museum', icon: 'pi-star' },
  { id: 'market', position: [4.8946, 52.3667], label: 'Market', icon: 'pi-shop', color: 'var(--p-orange-500)' },
  { id: 'station', position: [4.9003, 52.3791], label: 'Station', icon: 'pi-flag', severity: 'info' },
  { id: 'depot', position: [4.8412, 52.3702], label: 'Depot', icon: 'pi-lock', severity: 'danger' },
  { id: 'park', position: [4.8680, 52.3580], label: 'Park', severity: 'success' },
  { id: 'home', position: [4.9368, 52.3547], label: 'Home', icon: 'pi-home' },
];
/** A few hundred places in the middle of the area: they cluster, and a click on a cluster zooms in. */
const CROWD: readonly MapMarkerItem[] = Array.from({ length: 300 }, (_, i) => ({
  id: `p${i}`,
  position: [4.9 + Math.sin(i * 2.4) * (i / 1500), 52.37 + Math.cos(i * 2.4) * (i / 2500)] as LngLat,
  label: `Place ${i + 1}`,
  severity: (['info', 'success', 'warn', 'danger'] as const)[i % 4],
}));

/**
 * Basic
 * Places with their icon, colour or severity and name. A click selects one (`selectedId` is two-way, `onSelect` says which); the same places are in the page as a list for the keyboard.
 */
@Component({
  selector: 'ox-demo-map-markers-basic',
  imports: [OxMap, OxMapMarkers],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-markers [items]="places" [(selectedId)]="selected" />
    </ox-map>
    <p>Selected: {{ selected() ?? 'none' }}</p>
  `,
})
export class MapMarkersBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly places = PLACES;
  readonly selected = signal<string | null>('market');
}

/**
 * Clusters and pins
 * Places that would cover each other become a bubble with their count, and a click zooms in. `shape="pin"` puts the tip on the place; `[cluster]="false"` shows every place.
 */
@Component({
  selector: 'ox-demo-map-markers-clusters',
  imports: [Button, OxMap, OxMapMarkers],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-markers [items]="crowd" [shape]="shape()" [clusterRadius]="50" />
    </ox-map>
    <p-button size="small" severity="secondary" [label]="'Shape: ' + shape()" (onClick)="shape.set(shape() === 'disc' ? 'pin' : 'disc')" />
  `,
})
export class MapMarkersClustersDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly crowd = CROWD;
  readonly shape = signal<'disc' | 'pin'>('disc');
}

/**
 * Your own icons
 * An icon is a name in a registry of path data on a 24 × 24 box: `registerMarkerGlyph` adds yours, once.
 */
@Component({
  selector: 'ox-demo-map-markers-icons',
  imports: [OxMap, OxMapMarkers],
  template: `<ox-map [camera]="camera"><ox-map-markers [items]="places" /></ox-map>`,
})
export class MapMarkersIconsDemo {
  readonly camera = CAMERA;
  readonly places: readonly MapMarkerItem[] = [
    { id: 'tent', position: [4.87, 52.37], label: 'Tent', icon: 'app-tent', color: 'var(--p-teal-600)' },
    { id: 'peak', position: [4.93, 52.38], label: 'Peak', icon: 'app-peak', color: 'var(--p-indigo-500)' },
  ];

  constructor() {
    registerMarkerGlyph('app-tent', { fill: 'M12 3 2 20h20Zm0 6.5 5.6 9.5H6.4Z' });
    registerMarkerGlyph('app-peak', { fill: 'M2 20 9 6l4 8 2-3 7 9Z' });
  }
}

/**
 * One marker with your own content
 * `ox-map-marker` is an element at a position: put anything in it. With `draggable` it moves by pointer and with the arrow keys once focused, and `position` is two-way.
 */
@Component({
  selector: 'ox-demo-map-markers-element',
  imports: [OxMap, OxMapMarker],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-marker [(position)]="spot" draggable anchor="bottom" label="Meeting point">
        <span style="padding: 0.25rem 0.5rem; border-radius: 1rem; background: var(--p-primary-color); color: var(--p-primary-contrast-color)">Meet here</span>
      </ox-map-marker>
    </ox-map>
    <p>At {{ spot()[0].toFixed(4) }}, {{ spot()[1].toFixed(4) }}</p>
  `,
})
export class MapMarkersElementDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly spot = signal<LngLat>([4.9, 52.37]);
}

/**
 * Template
 * `oxMapMarkersItem` draws each entry of the list that stands for the canvas, `oxMapMarkerContent` what is at a marker's position.
 */
@Component({
  selector: 'ox-demo-map-markers-template',
  imports: [OxMap, OxMapMarkers, OxMapMarkersItem, OxMapMarker, OxMapMarkerContent],
  template: `
    <ox-map [camera]="camera">
      <ox-map-markers [items]="places" [(selectedId)]="selected">
        <ng-template oxMapMarkersItem let-item let-picked="selected">{{ picked ? '● ' : '' }}{{ item.label }} ({{ item.severity ?? 'normal' }})</ng-template>
      </ox-map-markers>
      <ox-map-marker [position]="[4.91, 52.36]">
        <ng-template oxMapMarkerContent let-position>
          <strong style="background: var(--p-content-background); padding: 0.125rem 0.375rem; border-radius: 0.25rem">{{ position[0].toFixed(2) }}</strong>
        </ng-template>
      </ox-map-marker>
    </ox-map>
  `,
})
export class MapMarkersTemplateDemo {
  readonly camera = CAMERA;
  readonly places = PLACES;
  readonly selected = signal<string | null>(null);
}
