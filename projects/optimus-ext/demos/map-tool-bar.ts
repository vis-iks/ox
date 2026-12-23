import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxKbd } from 'optimus-ext/kbd';
import { OxMap } from 'optimus-ext/map';
import { type MeasureValue, OxMapMeasure } from 'optimus-ext/map-measure';
import { OxMapToolBar, OxMapToolBarHint, OxMapToolBarTitle } from 'optimus-ext/map-tool-bar';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 12 } as const;

/**
 * Basic
 * The bar of the tool in use: its name and Done. Put it in the top corner while the tool is on and leave the tool on `onDone`; Esc does the same.
 */
@Component({
  selector: 'ox-demo-map-tool-bar-basic',
  imports: [ButtonModule, OxMap, OxMapToolBar],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" cursor="crosshair">
      @if (active()) {
        <ox-map-tool-bar oxCorner="top" title="Measure" icon="pi-arrows-h" (onDone)="active.set(false)" />
      }
    </ox-map>
    @if (!active()) {
      <p-button size="small" severity="secondary" label="Measure" [style]="{ marginTop: '1rem' }" (onClick)="active.set(true)" />
    }
  `,
})
export class MapToolBarBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly active = signal(true);
}

/**
 * Drawing: options, undo and Cancel
 * Whatever you put inside is the tool's options. `history` adds undo and redo (Ctrl+Z, Ctrl+Shift+Z), and while something is drawn `cancelable` makes Esc cancel it and Enter finish it. Click the map to add points; `ox-map-measure` draws them.
 */
@Component({
  selector: 'ox-demo-map-tool-bar-drawing',
  imports: [FormsModule, OxMap, OxMapMeasure, OxMapToolBar, SelectButton],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-measure #drawing [(value)]="value" [labels]="false" />
      <ox-map-tool-bar
        oxCorner="top"
        title="Draw"
        icon="pi-pencil"
        [history]="true"
        [canUndo]="drawing.canUndo()"
        [canRedo]="drawing.canRedo()"
        [cancelable]="value().points.length > 0 && !drawing.finished()"
        (onUndo)="drawing.undo()"
        (onRedo)="drawing.redo()"
        (onCancel)="drawing.clear()"
        (onDone)="drawing.finish()"
      >
        <p-selectbutton size="small" ariaLabelledBy="shape" [options]="shapes" optionLabel="label" optionValue="kind" [allowEmpty]="false" [ngModel]="value().kind" (ngModelChange)="drawing.setKind($event)" />
        <span id="shape" class="p-hidden-accessible">Shape</span>
      </ox-map-tool-bar>
    </ox-map>
  `,
})
export class MapToolBarDrawingDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly shapes = [
    { kind: 'line', label: 'Line' },
    { kind: 'area', label: 'Area' },
  ];
  readonly value = signal<MeasureValue>({ kind: 'line', points: [] });
}

/**
 * Template
 * `oxMapToolBarTitle` draws the tool's name, here with the distance so far, and `oxMapToolBarHint` the line under it, here with its key; the bar keeps its role, the live region and the buttons.
 */
@Component({
  selector: 'ox-demo-map-tool-bar-template',
  imports: [OxKbd, OxMap, OxMapMeasure, OxMapToolBar, OxMapToolBarHint, OxMapToolBarTitle],
  styles: `
    .title { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; white-space: nowrap; }
    .title span { font-variant-numeric: tabular-nums; }
  `,
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-measure #measure [(value)]="value" locale="en" />
      <ox-map-tool-bar
        oxCorner="top"
        title="Measure"
        [hint]="measure.finished() ? 'Drag a point to move it' : 'Click to add points, finish with'"
        [cancelable]="value().points.length > 0"
        (onCancel)="measure.clear()"
        (onDone)="measure.finish()"
      >
        <ng-template oxMapToolBarTitle let-tool>
          <div class="title">
            <strong>{{ tool.title }}</strong>
            <span>{{ measure.text() }}</span>
          </div>
        </ng-template>
        <ng-template oxMapToolBarHint let-text>
          {{ text }}
          @if (!measure.finished()) {
            <ox-kbd [keys]="['Enter']" />
          }
        </ng-template>
      </ox-map-tool-bar>
    </ox-map>
  `,
})
export class MapToolBarTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly value = signal<MeasureValue>({
    kind: 'line',
    points: [
      [4.869, 52.3625],
      [4.8906, 52.3569],
      [4.9142, 52.3636],
    ],
  });
}
