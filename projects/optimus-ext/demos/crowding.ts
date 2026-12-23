import { Component } from '@angular/core';
import { OxCrowding } from 'optimus-ext/crowding';

/**
 * Basic
 * The three levels, each with its word.
 */
@Component({
  selector: 'ox-demo-crowding-basic',
  imports: [OxCrowding],
  styles: `div { display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; }`,
  template: `
    <div>
      <ox-crowding [level]="1" />
      <ox-crowding [level]="2" />
      <ox-crowding [level]="3" />
    </div>
  `,
})
export class CrowdingBasicDemo {}

/**
 * Figures alone
 * For a dense row; the word is still read aloud.
 */
@Component({
  selector: 'ox-demo-crowding-figures',
  imports: [OxCrowding],
  styles: `div { display: flex; gap: 1.5rem; }`,
  template: `
    <div>
      <ox-crowding [level]="1" hideLabel />
      <ox-crowding [level]="2" hideLabel />
      <ox-crowding [level]="3" hideLabel />
    </div>
  `,
})
export class CrowdingFiguresDemo {}
