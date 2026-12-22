import { Component } from '@angular/core';
import { OxLevelMeter } from 'optimus-ext/level-meter';

@Component({
  selector: 'sc-scene-level-meter',
  imports: [OxLevelMeter],
  template: `
    @for (channel of channels; track channel.name) {
      <span>{{ channel.name }}</span>
      <ox-level-meter [level]="channel.level" [muted]="channel.muted" [label]="channel.name + ' level'" />
    }
  `,
  styles: ':host { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0.875rem 1.5rem; }',
})
export class LevelMeterScene {
  readonly channels = [
    { name: 'Bridge', level: 0.8, muted: false },
    { name: 'Car deck', level: 0.35, muted: false },
    { name: 'Engine room', level: 0.6, muted: true },
  ];
}
