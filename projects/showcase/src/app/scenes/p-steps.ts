import { Component } from '@angular/core';
import { Steps } from '@openng/optimus-ui/steps';

@Component({
  selector: 'sc-scene-p-steps',
  imports: [Steps],
  template: `
    <p-steps [model]="[{ label: 'Trip' }, { label: 'Tickets' }, { label: 'Payment' }]" [activeIndex]="1" />
  `,
})
export class StepsScene {}
