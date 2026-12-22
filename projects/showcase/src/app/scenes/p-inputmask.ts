import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputMask } from '@openng/optimus-ui/inputmask';

@Component({
  selector: 'sc-scene-p-inputmask',
  imports: [FormsModule, InputMask],
  template: `
    <p-inputmask mask="99-aaa-9" [(ngModel)]="plate" placeholder="99-abc-9" ariaLabel="Number plate" fluid />
  `,
})
export class InputmaskScene {
  readonly plate = signal('');
}
