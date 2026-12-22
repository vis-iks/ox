import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Listbox } from '@openng/optimus-ui/listbox';

@Component({
  selector: 'sc-scene-p-listbox',
  imports: [FormsModule, Listbox],
  template: `
    <p-listbox [options]="ships" [(ngModel)]="ship" ariaLabel="Ship" />
  `,
})
export class ListboxScene {
  readonly ships = ['Eider', 'Grutto', 'Scholekster', 'Wulp'];
  readonly ship = signal('Grutto');
}
