import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Password } from '@openng/optimus-ui/password';

@Component({
  selector: 'sc-scene-p-password',
  imports: [FormsModule, Password],
  template: `
    <p-password [(ngModel)]="password" [toggleMask]="true" ariaLabel="Password" fluid />
  `,
})
export class PasswordScene {
  readonly password = signal('low-tide-07');
}
