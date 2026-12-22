import { Component } from '@angular/core';
import { OxThresholdBars, type ThresholdBarItem } from 'optimus-ext/threshold-bars';

/**
 * Basic
 * Each bar with its warn and danger ticks, the exact value as text and a tiny trend; past a threshold an icon and a word say it as well as the colour.
 */
@Component({
  selector: 'ox-demo-threshold-bars-basic',
  imports: [OxThresholdBars],
  template: `<ox-threshold-bars [items]="items" />`,
})
export class ThresholdBarsBasicDemo {
  readonly items: readonly ThresholdBarItem[] = [
    { id: 'cpu', label: 'CPU', value: 3.1, max: 4, warn: 0.7, danger: 0.9, trend: [0.4, 0.6, 0.78, 0.77] },
    { id: 'memory', label: 'Memory', value: 6, max: 16, warn: 0.75, danger: 0.9, trend: [0.3, 0.35, 0.38, 0.375] },
    { id: 'disk', label: 'Disk', value: 470, max: 500, warn: 0.8, danger: 0.9, trend: [0.9, 0.92, 0.94] },
  ];
}

/**
 * Amount and no trend
 * `amount` writes the whole value as text when a number format is not enough, and `showTrend` off hides the trends.
 */
@Component({
  selector: 'ox-demo-threshold-bars-amount',
  imports: [OxThresholdBars],
  template: `<ox-threshold-bars [items]="items" [showTrend]="false" />`,
})
export class ThresholdBarsAmountDemo {
  readonly items: readonly ThresholdBarItem[] = [
    { id: 'seats', label: 'Seats', value: 42, max: 50, warn: 0.8, danger: 0.95, amount: '42 of 50 seats' },
    { id: 'api', label: 'API calls', value: 61_000, max: 100_000, warn: 0.8, danger: 0.95, trend: [0.2, 0.4, 0.61] },
  ];
}
