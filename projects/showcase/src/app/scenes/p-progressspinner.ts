import { Component } from '@angular/core';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';

@Component({
  selector: 'sc-scene-p-progressspinner',
  imports: [ProgressSpinner],
  template: `
    <p-progress-spinner ariaLabel="Loading" strokeWidth="4" [style]="{ width: '5rem', height: '5rem' }" />
  `,
})
export class ProgressspinnerScene {}
