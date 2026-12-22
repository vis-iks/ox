import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-form-inline',
  imports: [Button, InputText],
  template: `
    <input pInputText aria-label="Booking number" placeholder="Booking number" />
    <input pInputText aria-label="Last name" placeholder="Last name" />
    <p-button label="Find" />
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    input { flex: 1 1 10rem; min-width: 0; }
  `,
})
export class FormInlineScene {}
