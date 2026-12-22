import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RadioButton } from '@openng/optimus-ui/radiobutton';

@Component({
  selector: 'sc-scene-p-radiobutton',
  imports: [FormsModule, RadioButton],
  template: `
    @for (fare of fares; track fare) {
      <div><p-radiobutton name="fare" [inputId]="fare" [value]="fare" [(ngModel)]="chosen" /><label [for]="fare">{{ fare }}</label></div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
    div { display: flex; align-items: center; gap: 0.5rem; }
  `,
})
export class RadiobuttonScene {
  readonly fares = ['Single', 'Return', 'Season ticket'];
  readonly chosen = signal('Return');
}
