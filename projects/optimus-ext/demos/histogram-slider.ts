import { Component, signal } from '@angular/core';
import { type HistogramRange, OxHistogramSlider } from 'optimus-ext/histogram-slider';

const PRICES: readonly number[] = [3, 8, 14, 22, 30, 24, 17, 11, 6, 4, 2, 1];

/**
 * Basic
 * A range slider over a histogram of what is on offer. A side the handle has not left stays `null`: open.
 */
@Component({
  selector: 'ox-demo-histogram-slider-basic',
  imports: [OxHistogramSlider],
  template: `<ox-histogram-slider ariaLabel="Price" [min]="0" [max]="600" [bins]="prices" [(value)]="range" />`,
})
export class HistogramSliderBasicDemo {
  readonly prices = PRICES;
  readonly range = signal<HistogramRange>([null, null]);
}

/**
 * Formatted and without labels
 * `format` writes the numbers on the labels and for screen readers; `showLabels` off leaves the slider to a caption of your own.
 */
@Component({
  selector: 'ox-demo-histogram-slider-formatted',
  imports: [OxHistogramSlider],
  template: `
    <ox-histogram-slider ariaLabel="Price" [min]="0" [max]="600" [bins]="prices" [format]="euro" [(value)]="range" />
    <ox-histogram-slider ariaLabel="Price" [min]="0" [max]="600" [bins]="prices" [format]="euro" [showLabels]="false" [value]="[100, 400]" disabled />
  `,
})
export class HistogramSliderFormattedDemo {
  readonly prices = PRICES;
  readonly range = signal<HistogramRange>([100, null]);
  readonly euro = (value: number): string => `€ ${value}`;
}
