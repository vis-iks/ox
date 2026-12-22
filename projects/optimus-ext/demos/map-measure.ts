import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { type MeasureResult, type MeasureValue, OxMapMeasure } from 'optimus-ext/map-measure';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 13 } as const;
const FRAME = 'height: 24rem';

/**
 * Basic
 * Click to add points, with a live segment to the pointer; a double click, a double tap or Enter finishes. Drag a point to move it, right click it to remove it, Ctrl+Z undoes.
 */
@Component({
  selector: 'ox-demo-map-measure-basic',
  imports: [OxMap, OxMapMeasure],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-measure #measure [(value)]="drawing" (onFinish)="done.set($event)" />
    </ox-map>
    <p>{{ measure.text() }}@if (done()) { (finished) }</p>
  `,
})
export class MapMeasureBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly drawing = signal<MeasureValue>({ kind: 'line', points: [] });
  readonly done = signal<MeasureResult | null>(null);
}

/**
 * Area
 * `value` is two-way: start from a drawing you kept (in a URL, in a form) and measure an area, with its perimeter.
 */
@Component({
  selector: 'ox-demo-map-measure-area',
  imports: [OxMap, OxMapMeasure],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-measure #measure [(value)]="drawing" locale="en" />
    </ox-map>
    <p>{{ measure.text() }}</p>
  `,
})
export class MapMeasureAreaDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly drawing = signal<MeasureValue>({
    kind: 'area',
    points: [
      [4.89, 52.365],
      [4.915, 52.365],
      [4.915, 52.378],
      [4.895, 52.38],
    ],
  });
}

/**
 * Snapped line
 * `line` is the same points snapped to roads elsewhere: it is what is drawn and measured, and each leg is cut from it at the point nearest your click.
 */
@Component({
  selector: 'ox-demo-map-measure-snapped',
  imports: [OxMap, OxMapMeasure],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-measure #measure [(value)]="drawing" [line]="road" />
    </ox-map>
    <p>Along the road: {{ measure.text() }}; {{ measure.legs().length }} legs</p>
  `,
})
export class MapMeasureSnappedDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly drawing = signal<MeasureValue>({
    kind: 'line',
    points: [
      [4.89, 52.37],
      [4.9, 52.372],
      [4.915, 52.37],
    ],
  });
  readonly road: readonly LngLat[] = [
    [4.89, 52.37],
    [4.893, 52.3685],
    [4.9, 52.372],
    [4.908, 52.374],
    [4.915, 52.37],
  ];
}

/**
 * Your own panel
 * The measure is a template reference away: `legs()`, `totals()`, `canUndo()` and the methods are all a panel of your own needs.
 */
@Component({
  selector: 'ox-demo-map-measure-own',
  imports: [Button, OxMap, OxMapMeasure],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="${FRAME}">
      <ox-map-measure #measure [(value)]="drawing" [labels]="false" />
    </ox-map>
    <ol>
      @for (leg of measure.legs(); track leg.from) {
        <li>Leg {{ leg.from + 1 }}: {{ leg.length.toFixed(0) }} m</li>
      }
    </ol>
    <p-button size="small" severity="secondary" [disabled]="!measure.canUndo()" label="Undo" (onClick)="measure.undo()" />
  `,
})
export class MapMeasureOwnDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly drawing = signal<MeasureValue>({
    kind: 'line',
    points: [
      [4.89, 52.37],
      [4.9, 52.375],
    ],
  });
}
