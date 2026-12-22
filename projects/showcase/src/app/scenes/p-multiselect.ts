import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MultiSelect } from '@openng/optimus-ui/multiselect';

@Component({
  selector: 'sc-scene-p-multiselect',
  imports: [FormsModule, MultiSelect],
  template: `
    <p-multiselect [options]="ships" [(ngModel)]="chosen" display="chip" placeholder="Ships" ariaLabel="Ships" fluid />
  `,
})
export class MultiselectScene {
  readonly ships = ['Eider', 'Grutto', 'Scholekster', 'Wulp'];
  readonly chosen = signal(['Eider', 'Wulp']);
}
