import { Component } from '@angular/core';
import { OxThresholdBars, type ThresholdBarItem } from 'optimus-ext/threshold-bars';

@Component({
  selector: 'sc-scene-threshold-bars',
  imports: [OxThresholdBars],
  template: `<ox-threshold-bars [items]="tanks" />`,
})
export class ThresholdBarsScene {
  readonly tanks: readonly ThresholdBarItem[] = [
    { id: 'cars', label: 'Car deck', value: 58, max: 62, warn: 0.8, danger: 0.9, trend: [0.4, 0.61, 0.82, 0.94] },
    { id: 'waste', label: 'Waste water', value: 9.6, max: 12, warn: 0.75, danger: 0.9, trend: [0.52, 0.6, 0.71, 0.8] },
    { id: 'battery', label: 'Battery load', value: 420, max: 1000, warn: 0.75, danger: 0.9, trend: [0.38, 0.45, 0.4, 0.42] },
  ];
}
