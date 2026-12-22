import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputOtp } from '@openng/optimus-ui/inputotp';

@Component({
  selector: 'sc-scene-p-inputotp',
  imports: [FormsModule, InputOtp],
  template: `
    <p-inputotp [(ngModel)]="code" [length]="6" [integerOnly]="true" />
  `,
})
export class InputotpScene {
  readonly code = signal('4821');
}
