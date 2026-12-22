import { Component } from '@angular/core';
import { OxScoreBreakdown, type ScoreBreakdownCategory } from 'optimus-ext/score-breakdown';

const CATEGORIES: readonly ScoreBreakdownCategory[] = [
  { label: 'Staff', value: 9.2 },
  { label: 'Location', value: 8.4 },
  { label: 'Cleanliness', value: 8.9 },
  { label: 'Value for money', value: 7.6 },
];

/**
 * Basic
 * The overall score, a verdict and caption written by the page, and one bar per category with the highest marked.
 */
@Component({
  selector: 'ox-demo-score-breakdown-basic',
  imports: [OxScoreBreakdown],
  template: `<ox-score-breakdown [score]="8.7" scoreLabel="Fabulous" caption="1,284 reviews" [categories]="categories" />`,
})
export class ScoreBreakdownBasicDemo {
  readonly categories = CATEGORIES;
}

/**
 * Own scale
 * `max` sets what a full bar is, `formatter` how a number reads, and `highlightTop` off keeps every bar the same colour.
 */
@Component({
  selector: 'ox-demo-score-breakdown-scale',
  imports: [OxScoreBreakdown],
  template: `<ox-score-breakdown [score]="82" [max]="100" [formatter]="whole" [highlightTop]="false" scoreLabel="Pass" [categories]="categories" />`,
})
export class ScoreBreakdownScaleDemo {
  readonly whole = (value: number): string => String(Math.round(value));
  readonly categories: readonly ScoreBreakdownCategory[] = [
    { label: 'Correctness', value: 90 },
    { label: 'Style', value: 74 },
    { label: 'Tests', value: 82 },
  ];
}
