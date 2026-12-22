import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import { type MapHint, MapHintSources, OxMapHint, OxMapHints } from 'optimus-ext/map-hints';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 9 } as const;

/**
 * Basic
 * Messages on the map, one per source, stacked in order of their ids. A warning has its own tone and a button of its own; `onAction` says which was pressed.
 */
@Component({
  selector: 'ox-demo-map-hints-basic',
  imports: [OxMap, OxMapHints],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-hints oxCorner="top" [hints]="hints()" (onAction)="retry($event.action)" />
    </ox-map>
    <p>{{ log() }}</p>
  `,
})
export class MapHintsBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly log = signal('');
  readonly hints = signal<readonly MapHint[]>([
    { id: 'places', text: 'Showing the 200 nearest places', tone: 'info' },
    { id: 'transit', text: 'Vehicles could not be loaded', tone: 'warn', action: { id: 'retry', label: 'Try again' } },
  ]);

  retry(action: string): void {
    this.log.set(`Pressed ${action}`);
    this.hints.update((hints) => hints.filter((hint) => hint.id !== 'transit'));
  }
}

/**
 * Only when zoomed out
 * A hint with `minZoom` shows only while the map is zoomed out below it, and `zoomIn` gives it a "Zoom in" button that goes there. Zoom in, and it goes by itself.
 */
@Component({
  selector: 'ox-demo-map-hints-zoom',
  imports: [OxMap, OxMapHints],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-hints oxCorner="top" [hints]="hints" />
    </ox-map>
  `,
})
export class MapHintsZoomDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly hints: readonly MapHint[] = [
    { id: 'cafes', text: 'Zoom in to see cafés', minZoom: 13, zoomIn: true },
    { id: 'shops', text: 'Zoom in to see shops', minZoom: 15 },
  ];
}

/**
 * Sources and template
 * `MapHintSources` is where each part of a page leaves its own message, or takes it away with `null`. `oxMapHint` draws the icon and text of every hint.
 */
@Component({
  selector: 'ox-demo-map-hints-template',
  imports: [Button, OxMap, OxMapHints, OxMapHint],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-hints oxCorner="top" [hints]="sources.hints()">
        <ng-template oxMapHint let-view><strong>{{ view.hint.id }}</strong>: {{ view.hint.text }}</ng-template>
      </ox-map-hints>
    </ox-map>
    <p-button size="small" severity="secondary" [label]="on() ? 'Clear the message' : 'Set a message'" (onClick)="toggle()" />
  `,
})
export class MapHintsTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly sources = new MapHintSources();
  readonly on = signal(true);

  constructor() {
    this.sources.set('layers', { text: 'Two layers are hidden at this zoom' });
  }

  toggle(): void {
    this.on.update((on) => !on);
    this.sources.set('layers', this.on() ? { text: 'Two layers are hidden at this zoom' } : null);
  }
}
