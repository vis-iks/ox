import { Component } from '@angular/core';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-inputtext',
  imports: [InputText],
  template: `
    <input pInputText aria-label="Name" value="Ines Carvalho" />
    <input pInputText aria-label="Harbour" placeholder="Harbour" />
    <input pInputText aria-label="Closed" value="Closed" disabled />
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
  `,
})
export class InputtextScene {}
