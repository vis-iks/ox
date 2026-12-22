import { Component, signal } from '@angular/core';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';

/**
 * Basic
 * Steps through the versions of one thing; it emits the index asked for and you move `index`. Hidden below two.
 */
@Component({
  selector: 'ox-demo-pager-stepper-basic',
  imports: [OxPagerStepper],
  template: `
    <ox-pager-stepper [index]="index()" [total]="answers.length" label="Response" (onChange)="index.set($event)" />
    <p>{{ answers[index()] }}</p>
  `,
})
export class PagerStepperBasicDemo {
  readonly answers = ['First draft of the answer.', 'A shorter second take.', 'The formal version.'];
  readonly index = signal(1);
}

/**
 * Own texts
 * `previousLabel`, `nextLabel` and `positionLabel` replace the texts from the translation, for a page that words them itself.
 */
@Component({
  selector: 'ox-demo-pager-stepper-labels',
  imports: [OxPagerStepper],
  template: `
    <ox-pager-stepper [index]="index()" [total]="4" previousLabel="Earlier draft" nextLabel="Later draft" [positionLabel]="'Draft ' + (index() + 1) + ' of 4'" (onChange)="index.set($event)" />
  `,
})
export class PagerStepperLabelsDemo {
  readonly index = signal(0);
}
