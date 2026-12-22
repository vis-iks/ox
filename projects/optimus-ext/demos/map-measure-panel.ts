import { Component, signal } from '@angular/core';
import { OxMap } from 'optimus-ext/map';
import { type MeasureValue, OxMapMeasure } from 'optimus-ext/map-measure';
import { OxMapMeasurePanel } from 'optimus-ext/map-measure-panel';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';

/**
 * Basic
 * Give the panel the measure (`#m` on `ox-map-measure`): it lists every leg, highlights the one you point at, removes a point, undoes, and says what to do next.
 */
@Component({
  selector: 'ox-demo-map-measure-panel-basic',
  imports: [OxMap, OxMapMeasure, OxMapMeasurePanel],
  template: `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem">
      <ox-map [basemap]="basemap" [camera]="{ center: [4.9, 52.37], zoom: 13 }" style="height: 24rem">
        <ox-map-measure #m [(value)]="drawing" />
      </ox-map>
      <ox-map-measure-panel [measure]="m" locale="en" />
    </div>
  `,
})
export class MapMeasurePanelBasicDemo {
  readonly basemap = STREETS;
  readonly drawing = signal<MeasureValue>({
    kind: 'line',
    points: [
      [4.89, 52.37],
      [4.9, 52.375],
      [4.915, 52.372],
    ],
  });
}

/**
 * Read only
 * Without a measure the panel shows `value` and nothing can be changed: a saved measurement in a list.
 */
@Component({
  selector: 'ox-demo-map-measure-panel-readonly',
  imports: [OxMapMeasurePanel],
  template: `<ox-map-measure-panel [value]="saved" locale="en" />`,
})
export class MapMeasurePanelReadonlyDemo {
  readonly saved: MeasureValue = {
    kind: 'area',
    points: [
      [4.89, 52.365],
      [4.915, 52.365],
      [4.915, 52.378],
    ],
  };
}
