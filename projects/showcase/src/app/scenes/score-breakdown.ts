import { Component } from '@angular/core';
import { OxScoreBreakdown, type ScoreBreakdownCategory } from 'optimus-ext/score-breakdown';

@Component({
  selector: 'sc-scene-score-breakdown',
  imports: [OxScoreBreakdown],
  template: `<ox-score-breakdown [score]="8.6" scoreLabel="Very good" caption="2,318 passengers" [categories]="categories" />`,
})
export class ScoreBreakdownScene {
  readonly categories: readonly ScoreBreakdownCategory[] = [
    { label: 'Crew', value: 9.3 },
    { label: 'On time', value: 7.9 },
    { label: 'Comfort', value: 8.4 },
    { label: 'Coffee', value: 6.8 },
  ];
}
