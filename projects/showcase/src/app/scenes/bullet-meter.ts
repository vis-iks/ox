import { Component } from '@angular/core';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';

@Component({
  selector: 'sc-scene-bullet-meter',
  imports: [OxBulletMeter],
  template: `
    @for (load of loads; track load.ship) {
      <div>
        <p><span>{{ load.ship }}</span><span>{{ load.tonnes }} t</span></p>
        <ox-bullet-meter [value]="load.tonnes" [target]="320" [max]="400" [label]="'Load on ' + load.ship" />
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: 1rem; }
    p { display: flex; justify-content: space-between; margin: 0 0 0.375rem; font-variant-numeric: tabular-nums; }
  `,
})
export class BulletMeterScene {
  readonly loads = [
    { ship: 'Eider', tonnes: 214 },
    { ship: 'Scholekster', tonnes: 338 },
    { ship: 'Grutto', tonnes: 412 },
  ];
}
