import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import { OxMapSwipe, OxMapSwipeHandle, OxMapSwipeLabel, type SwipeSide } from 'optimus-ext/map-swipe';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const AERIAL = ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'];
const CAMERA = { center: [4.9, 52.37], zoom: 13 } as const;

/**
 * Basic
 * Inside `ox-map` the swipe lies over it: the left side is `clear` (the page's own map shows through), the right side is aerial. The map keeps its gestures; drag the divider or use the arrow keys.
 */
@Component({
  selector: 'ox-demo-map-swipe-basic',
  imports: [OxMap, OxMapSwipe],
  template: `
    <ox-map [basemap]="streets" [camera]="camera" style="height: 26rem">
      <ox-map-swipe [left]="left" [right]="right" [(split)]="split" />
    </ox-map>
    <p>The divider is at {{ split() }}%</p>
  `,
})
export class MapSwipeBasicDemo {
  readonly streets = STREETS;
  readonly camera = CAMERA;
  readonly left: SwipeSide = { clear: true, label: 'Streets' };
  readonly right: SwipeSide = { basemap: { tiles: AERIAL, attribution: 'Esri' }, label: 'Aerial' };
  readonly split = signal(50);
}

/**
 * Two maps on their own
 * Outside `ox-map` the swipe is the map: two interactive maps that move together, each with a basemap of its own. A side changed later swaps only that map's style.
 */
@Component({
  selector: 'ox-demo-map-swipe-own',
  imports: [Button, OxMapSwipe],
  template: `
    <div style="height: 26rem">
      <ox-map-swipe [left]="left()" [right]="right" [center]="[4.9, 52.37]" [zoom]="13" />
    </div>
    <p-button size="small" severity="secondary" label="Swap the left side" (onClick)="swap()" />
  `,
})
export class MapSwipeOwnDemo {
  readonly left = signal<SwipeSide>({ basemap: STREETS, label: 'Streets' });
  readonly right: SwipeSide = { basemap: 'https://tiles.openfreemap.org/styles/dark', label: 'Dark' };
  swap(): void {
    this.left.update((side) => (side.label === 'Streets' ? { basemap: 'https://tiles.openfreemap.org/styles/positron', label: 'Light' } : { basemap: STREETS, label: 'Streets' }));
  }
}

/**
 * Template
 * Draw the side labels and the handle yourself with `ng-template[oxMapSwipeLabel]` and `ng-template[oxMapSwipeHandle]`.
 */
@Component({
  selector: 'ox-demo-map-swipe-template',
  imports: [OxMap, OxMapSwipe, OxMapSwipeLabel, OxMapSwipeHandle],
  template: `
    <ox-map [basemap]="streets" [camera]="camera" style="height: 26rem">
      <ox-map-swipe [left]="left" [right]="right" [split]="35">
        <ng-template oxMapSwipeLabel let-side let-name="side">
          <strong>{{ name === 'left' ? 'Now' : 'Aerial' }}: {{ side.label }}</strong>
        </ng-template>
        <ng-template oxMapSwipeHandle let-split>
          <span>{{ split }}</span>
        </ng-template>
      </ox-map-swipe>
    </ox-map>
  `,
})
export class MapSwipeTemplateDemo {
  readonly streets = STREETS;
  readonly camera = CAMERA;
  readonly left: SwipeSide = { clear: true, label: 'streets' };
  readonly right: SwipeSide = { basemap: { tiles: AERIAL, attribution: 'Esri' }, label: 'photo' };
}
