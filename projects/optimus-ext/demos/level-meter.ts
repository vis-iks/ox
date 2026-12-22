import { Component, signal } from '@angular/core';
import { OxLevelMeter } from 'optimus-ext/level-meter';

/**
 * Basic
 * A row of segments for a level from 0 to 1 that your page measures (a microphone check).
 */
@Component({
  selector: 'ox-demo-level-meter-basic',
  imports: [OxLevelMeter],
  template: `<ox-level-meter [level]="level()" label="Microphone level" />`,
})
export class LevelMeterBasicDemo {
  readonly level = signal(0.6);
}

/**
 * Dots and muted
 * `variant="dots"` bounces three bars with the voice, as on a speaking tile; `muted` shows it flat and says so.
 */
@Component({
  selector: 'ox-demo-level-meter-dots',
  imports: [OxLevelMeter],
  template: `
    <ox-level-meter variant="dots" [level]="0.8" label="Ana is speaking" />
    <ox-level-meter variant="dots" [level]="0.8" muted label="Ben" />
    <ox-level-meter [segments]="8" [level]="0.5" muted label="Microphone level" />
  `,
})
export class LevelMeterDotsDemo {}
