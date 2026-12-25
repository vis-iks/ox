import { Component, computed, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapCallout, OxMapCalloutClose } from 'optimus-ext/map-callout';
import { OxMapMarkers } from 'optimus-ext/map-markers';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 12 } as const;

/**
 * Basic
 * A card with a tail on a point. It stays inside the map, opens towards the middle and flips when there is no room; drag the map to see it follow.
 */
@Component({
  selector: 'ox-demo-map-callout-basic',
  imports: [OxMap, OxMapCallout],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-callout [position]="position"><strong>Dam Square</strong><div style="font-size: 0.875rem; color: var(--p-text-muted-color)">The heart of the city</div></ox-map-callout>
    </ox-map>
  `,
})
export class MapCalloutBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly position: LngLat = [4.8936, 52.3731];
}

/**
 * Accent, variant and closing
 * `accent` colours the frame; `variant="bubble"` makes it a speech bubble. With `closable` a close button and Esc close it, and `open` is two-way.
 */
@Component({
  selector: 'ox-demo-map-callout-closable',
  imports: [Button, OxMap, OxMapCallout],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-callout [position]="a" accent="var(--p-orange-500)" closable [(open)]="open">Museum quarter</ox-map-callout>
      <ox-map-callout [position]="b" accent="var(--p-teal-500)" variant="bubble" side="below">Meet at the station?</ox-map-callout>
    </ox-map>
    <p-button size="small" severity="secondary" label="Show the card again" [disabled]="open()" (onClick)="open.set(true)" />
  `,
  styles: `p-button { display: block; margin-top: 0.75rem; }`,
})
export class MapCalloutClosableDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly a: LngLat = [4.8852, 52.3600];
  readonly b: LngLat = [4.9003, 52.3791];
  readonly open = signal(true);
}

/**
 * With markers
 * Open a callout for the place that was picked, and take it away on `onClose`.
 */
@Component({
  selector: 'ox-demo-map-callout-markers',
  imports: [OxMap, OxMapMarkers, OxMapCallout],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-markers [items]="places" [cluster]="false" [(selectedId)]="selected" />
      @if (current(); as place) {
        <ox-map-callout [position]="place.position" [gap]="30" closable (onClose)="selected.set(null)">
          <strong>{{ place.label }}</strong>
        </ox-map-callout>
      }
    </ox-map>
  `,
})
export class MapCalloutMarkersDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly places = [
    { id: 'museum', position: [4.8852, 52.36] as LngLat, label: 'Museum', icon: 'pi-star' },
    { id: 'station', position: [4.9003, 52.3791] as LngLat, label: 'Station', icon: 'pi-flag' },
  ];
  readonly selected = signal<string | null>('museum');
  protected readonly current = computed(() => this.places.find((place) => place.id === this.selected()) ?? null);
}

/**
 * Template
 * `oxMapCalloutClose` draws the close button; call `close()` from it. The roles and keys stay with the callout.
 */
@Component({
  selector: 'ox-demo-map-callout-template',
  imports: [Button, OxMap, OxMapCallout, OxMapCalloutClose],
  template: `
    <ox-map [camera]="camera">
      <ox-map-callout [position]="position" closable>
        <ng-template oxMapCalloutClose let-label let-close="close"><p-button size="small" severity="secondary" [label]="label" (onClick)="close()" /></ng-template>
        Your own close button.
      </ox-map-callout>
    </ox-map>
  `,
})
export class MapCalloutTemplateDemo {
  readonly camera = CAMERA;
  readonly position: LngLat = [4.9, 52.37];
}
