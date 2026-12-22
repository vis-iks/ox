import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Slider } from '@openng/optimus-ui/slider';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import { type MapFramesFrame, OxMapFrames, OxMapFramesPlayer } from 'optimus-ext/map-frames';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';

/** One satellite picture per day (NASA GIBS, MODIS), served from one of two hosts to show an array of tile URLs. */
const FRAMES: readonly MapFramesFrame[] = ['2025-06-10', '2025-06-11', '2025-06-12', '2025-06-13', '2025-06-14', '2025-06-15'].map((day, i) => ({
  id: day,
  time: Date.parse(`${day}T12:00:00Z`),
  tiles: [
    `https://gibs-a.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${day}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
    `https://gibs-b.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${day}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
  ],
  future: i >= 4,
}));
const CAMERA = { center: [5, 52], zoom: 5 } as const;

/**
 * Basic
 * A series of pictures: each is a layer that loads from the start and only the one on show is opaque, so playing never flickers. `index` and `playing` are two-way; the last two frames are marked as a forecast.
 */
@Component({
  selector: 'ox-demo-map-frames-basic',
  imports: [OxMap, OxMapFrames],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="height: 26rem">
      <ox-map-frames oxCorner="bottom-left" [frames]="frames" [(index)]="index" [(playing)]="playing" [interval]="900" [now]="now" [opacity]="0.85" attribution="NASA GIBS" [maxZoom]="9" />
    </ox-map>
    <p>Frame {{ index() + 1 }} of {{ frames.length }}{{ playing() ? ', playing' : '' }}</p>
  `,
})
export class MapFramesBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly frames = FRAMES;
  readonly now = FRAMES[3].time;
  readonly index = signal(3);
  readonly playing = signal(false);
}

/**
 * Your own controls
 * `controls` off draws only the frames; `index` is yours to drive, here by a range input.
 */
@Component({
  selector: 'ox-demo-map-frames-own',
  imports: [Slider, FormsModule, OxMap, OxMapFrames],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="height: 24rem">
      <ox-map-frames [controls]="false" [frames]="frames" [index]="index()" [opacity]="1" [maxZoom]="9" />
    </ox-map>
    <p>Day</p>
    <p-slider [min]="0" [max]="frames.length - 1" [(ngModel)]="index" ariaLabel="Day" [style]="{ width: '12rem' }" />
  `,
})
export class MapFramesOwnDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly frames = FRAMES;
  readonly index = signal(0);
}

/**
 * Template
 * Draw the player yourself with `ng-template[oxMapFramesPlayer]`: you get the frames, the index and `setIndex` and `setPlaying`; the frames and the loop stay the component's.
 */
@Component({
  selector: 'ox-demo-map-frames-template',
  imports: [Button, OxMap, OxMapFrames, OxMapFramesPlayer],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera" style="height: 24rem">
      <ox-map-frames oxCorner="bottom-left" [frames]="frames" [(index)]="index" [maxZoom]="9">
        <ng-template oxMapFramesPlayer let-list let-i="index" let-setIndex="setIndex">
          <div style="display: flex; gap: 0.25rem">
            @for (frame of list; track frame.id) {
              <p-button size="small" severity="secondary" [outlined]="!($index === i)" [label]="frame.id.slice(8)" (onClick)="setIndex($index)" />
            }
          </div>
        </ng-template>
      </ox-map-frames>
    </ox-map>
  `,
})
export class MapFramesTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly frames = FRAMES;
  readonly index = signal(2);
}
