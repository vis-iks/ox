import { Component } from '@angular/core';
import { ProgressBar } from '@openng/optimus-ui/progressbar';

@Component({
  selector: 'sc-scene-p-progressbar',
  imports: [ProgressBar],
  template: `
    <p-progressbar [value]="64" />
    <p-progressbar mode="indeterminate" [style]="{ height: '6px' }" />
  `,
  styles: `
    :host { display: grid; gap: 1.25rem; }
  `,
})
export class ProgressbarScene {}
