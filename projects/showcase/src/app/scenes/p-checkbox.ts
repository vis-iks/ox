import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';

@Component({
  selector: 'sc-scene-p-checkbox',
  imports: [Checkbox, FormsModule],
  template: `
    @for (extra of extras; track extra) {
      <div><p-checkbox [inputId]="extra" [value]="extra" [(ngModel)]="chosen" /><label [for]="extra">{{ extra }}</label></div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
    div { display: flex; align-items: center; gap: 0.5rem; }
  `,
})
export class CheckboxScene {
  readonly extras = ['Bicycle', 'Dog', 'Luggage cart'];
  readonly chosen = signal(['Bicycle']);
}
