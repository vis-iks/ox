import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import { type DrawFeature, type DrawMode, OxMapDraw, buildFeature } from 'optimus-ext/map-draw';
import type { FeatureCollection } from 'geojson';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 13 } as const;
const FRAME = 'height: 26rem';
const MODES: readonly DrawMode[] = ['select', 'point', 'line', 'polygon', 'circle', 'rectangle'];

/**
 * Basic
 * Pick a shape to draw and click the map: Enter, a double click or a press on the last point finishes a line or an area; a circle takes a centre and a point on its edge, a rectangle two corners. In Select, drag a vertex, drag the middle of a side to add one, right click a vertex to remove it. Backspace deletes, Ctrl+Z undoes.
 */
@Component({
  selector: 'ox-demo-map-draw-basic',
  imports: [Button, OxMap, OxMapDraw],
  template: `
    <div style="display: flex; gap: 0.25rem; margin-bottom: 0.5rem">
      @for (one of modes; track one) {
        <p-button size="small" severity="secondary" [outlined]="!(mode() === one)" [label]="one" (onClick)="mode.set(one)" />
      }
    </div>
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-draw [(features)]="features" [(mode)]="mode" [(selected)]="selected" />
    </ox-map>
    <p>{{ features().length }} shapes{{ selected() ? ', selected ' + selected() : '' }}</p>
  `,
})
export class MapDrawBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly modes = MODES;
  readonly mode = signal<DrawMode>('polygon');
  readonly selected = signal<string | null>(null);
  readonly features = signal<readonly DrawFeature[]>([
    buildFeature('polygon', 'draw-1', [
      [4.89, 52.365],
      [4.905, 52.365],
      [4.905, 52.375],
      [4.895, 52.378],
    ]),
    buildFeature('circle', 'draw-2', [[4.915, 52.372], [4.919, 52.372]], { color: 'var(--p-orange-500)' }),
  ]);
}

/**
 * Snapping and saving
 * New points snap to the vertices and sides of `snapTo` (a parcel layer here) and of your other shapes. `features` is plain GeoJSON: it is what you save, and the outputs say what changed.
 */
@Component({
  selector: 'ox-demo-map-draw-snap',
  imports: [OxMap, OxMapDraw],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-draw [(features)]="features" mode="polygon" [snapTo]="parcels" [snapRadius]="14" [once]="true" (onDraw)="log('drew ' + $event.id)" (onEdit)="log($event.action + ' ' + $event.feature.id)" (onDelete)="log('deleted ' + $event.id)" />
    </ox-map>
    <p>{{ lastEvent() }}</p>
    <pre>{{ saved() }}</pre>
  `,
})
export class MapDrawSnapDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly features = signal<readonly DrawFeature[]>([]);
  readonly lastEvent = signal('Nothing yet');
  readonly parcels: FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [4.895, 52.366],
              [4.905, 52.366],
              [4.905, 52.372],
              [4.895, 52.372],
              [4.895, 52.366],
            ],
          ],
        },
      },
    ],
  };
  saved = () => JSON.stringify(this.features().map((f) => ({ id: f.id, shape: f.properties.shape })));
  log(text: string): void {
    this.lastEvent.set(text);
  }
}

/**
 * Template
 * `ox-map-draw` has no markup of its own, so a toolbar is yours: here the mode, undo and redo and delete are buttons that call its methods through a template reference.
 */
@Component({
  selector: 'ox-demo-map-draw-template',
  imports: [Button, OxMap, OxMapDraw],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-draw #draw [(features)]="features" [(mode)]="mode" [(selected)]="selected" color="var(--p-teal-500)" />
      <div oxCorner="top-left" style="display: flex; gap: 0.25rem; padding: 0.25rem">
        <p-button size="small" severity="secondary" label="Line" (onClick)="mode.set('line')" />
        <p-button size="small" severity="secondary" label="Box" (onClick)="mode.set('rectangle')" />
        <p-button size="small" severity="secondary" [disabled]="!draw.canUndo()" label="Undo" (onClick)="draw.undo()" />
        <p-button size="small" severity="secondary" [disabled]="!draw.canRedo()" label="Redo" (onClick)="draw.redo()" />
        <p-button size="small" severity="secondary" [disabled]="!selected()" label="Delete" (onClick)="draw.delete()" />
      </div>
    </ox-map>
  `,
})
export class MapDrawTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly features = signal<readonly DrawFeature[]>([]);
  readonly mode = signal<DrawMode>('line');
  readonly selected = signal<string | null>(null);
}
