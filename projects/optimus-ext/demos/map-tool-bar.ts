import { Component, computed, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapToolBar, OxMapToolBarHint, OxMapToolBarTitle } from 'optimus-ext/map-tool-bar';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 12 } as const;

/**
 * Basic
 * The bar of the tool in use: its name, one line of what to do next, and Done. Put it in the top corner while the tool is on and leave the tool on `onDone`; Esc does the same.
 */
@Component({
  selector: 'ox-demo-map-tool-bar-basic',
  imports: [OxMap, OxMapToolBar],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" cursor="crosshair">
      @if (active()) {
        <ox-map-tool-bar oxCorner="top" title="Measure" icon="pi-arrows-h" hint="Click points, double-click to finish" (onDone)="active.set(false)" />
      }
    </ox-map>
    <p>{{ active() ? 'Measuring' : 'The tool is off' }}</p>
  `,
})
export class MapToolBarBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly active = signal(true);
}

/**
 * Drawing: options, undo and Cancel
 * Whatever you put inside is the tool's options. `history` adds undo and redo (Ctrl+Z, Ctrl+Shift+Z), and while something is drawn `cancelable` makes Esc cancel it and Enter finish it. Click the map to add points.
 */
@Component({
  selector: 'ox-demo-map-tool-bar-drawing',
  imports: [OxMap, OxMapToolBar, ButtonModule],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" cursor="crosshair" (onMapClick)="add($event.position)">
      <ox-map-tool-bar
        oxCorner="top"
        title="Draw a line"
        icon="pi-pencil"
        [hint]="hint()"
        [history]="true"
        [canUndo]="points().length > 0"
        [canRedo]="undone().length > 0"
        [cancelable]="points().length > 0"
        (onUndo)="undo()"
        (onRedo)="redo()"
        (onCancel)="points.set([])"
        (onDone)="points.set([])"
      >
        <p-button type="button" size="small" severity="secondary" [text]="true" [label]="snap() ? 'Snap on' : 'Snap off'" (onClick)="snap.set(!snap())" />
      </ox-map-tool-bar>
    </ox-map>
    <p>{{ points().length }} points</p>
  `,
})
export class MapToolBarDrawingDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly points = signal<readonly LngLat[]>([]);
  readonly undone = signal<readonly LngLat[]>([]);
  readonly snap = signal(true);
  readonly hint = computed(() => (this.points().length ? 'Click to add a point · Enter to finish' : 'Click the map to start'));

  add(point: LngLat): void {
    this.points.update((points) => [...points, point]);
    this.undone.set([]);
  }
  undo(): void {
    const last = this.points().at(-1);
    if (!last) return;
    this.points.update((points) => points.slice(0, -1));
    this.undone.update((undone) => [...undone, last]);
  }
  redo(): void {
    const last = this.undone().at(-1);
    if (!last) return;
    this.undone.update((undone) => undone.slice(0, -1));
    this.points.update((points) => [...points, last]);
  }
}

/**
 * Template
 * `oxMapToolBarTitle` draws the tool's name and icon, `oxMapToolBarHint` the line under it; the bar keeps its role, the live region and the buttons.
 */
@Component({
  selector: 'ox-demo-map-tool-bar-template',
  imports: [OxMap, OxMapToolBar, OxMapToolBarTitle, OxMapToolBarHint],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-tool-bar oxCorner="top" title="Measure" hint="Click points" [keys]="false">
        <ng-template oxMapToolBarTitle let-tool><em>{{ tool.title }}</em></ng-template>
        <ng-template oxMapToolBarHint let-text><small>{{ text }}</small></ng-template>
      </ox-map-tool-bar>
    </ox-map>
  `,
})
export class MapToolBarTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
}
