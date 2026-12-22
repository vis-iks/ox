import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { destinationPoint } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { type FollowState, OxMapFollow, OxMapFollowIcon } from 'optimus-ext/map-follow';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const CAMERA = { center: [4.9, 52.37], zoom: 12 } as const;

/**
 * Basic
 * The device's own position. The browser is asked only when the button is pressed; the map then keeps the dot in the middle until you drag it away, and the button says "Resume".
 */
@Component({
  selector: 'ox-demo-map-follow-basic',
  imports: [OxMap, OxMapFollow],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-follow oxCorner="bottom-right" />
    </ox-map>
  `,
})
export class MapFollowBasicDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
}

/**
 * A moving thing
 * Give it a `position` (and a `heading` and `accuracy`) and it follows that, without asking the device. `state` is two-way, and `headingUp` turns the map to where the vehicle is going.
 */
@Component({
  selector: 'ox-demo-map-follow-moving',
  imports: [Checkbox, FormsModule, OxMap, OxMapFollow],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-follow oxCorner="top-right" [position]="bus().position" [heading]="bus().heading" [accuracy]="40" [headingUp]="up()" [followZoom]="14" [(state)]="state" />
    </ox-map>
    <p>
      State: {{ state() }}
      <p-checkbox inputId="heading-up" [binary]="true" [(ngModel)]="up" />&ngsp;<label for="heading-up">heading up</label>
    </p>
  `,
})
export class MapFollowMovingDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
  readonly state = signal<FollowState>('off');
  readonly up = signal(false);
  private readonly angle = signal(0);
  /** A bus on a loop of 2 km round the centre. */
  readonly bus = computed(() => {
    const angle = this.angle();
    return { position: destinationPoint([4.9, 52.37], angle, 2000), heading: (angle + 90) % 360 };
  });

  constructor() {
    const timer = setInterval(() => this.angle.update((angle) => (angle + 2) % 360), 500);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}

/**
 * Template
 * `oxMapFollowIcon` draws the icon of the button in each state; `inset` keeps the position clear of a panel on the left, and the dot and circle can be switched off.
 */
@Component({
  selector: 'ox-demo-map-follow-template',
  imports: [OxMap, OxMapFollow, OxMapFollowIcon],
  template: `
    <ox-map [basemap]="basemap" [camera]="camera">
      <ox-map-follow oxCorner="bottom-right" [position]="[4.9, 52.37]" [inset]="{ left: 160, right: 0, top: 0, bottom: 0 }" [showAccuracy]="false">
        <ng-template oxMapFollowIcon let-view><b aria-hidden="true">{{ view.state === 'off' ? '◎' : view.state === 'following' ? '◉' : '○' }}</b></ng-template>
      </ox-map-follow>
    </ox-map>
  `,
})
export class MapFollowTemplateDemo {
  readonly basemap = STREETS;
  readonly camera = CAMERA;
}
