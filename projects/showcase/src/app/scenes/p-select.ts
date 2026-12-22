import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';

@Component({
  selector: 'sc-scene-p-select',
  imports: [FormsModule, Select],
  template: `
    <p-select [options]="ships" [(ngModel)]="ship" [showClear]="true" placeholder="Ship" ariaLabel="Ship" fluid />
  `,
})
export class SelectScene {
  readonly ships = ['Eider', 'Grutto', 'Scholekster', 'Wulp'];
  readonly ship = signal('Eider');
}
