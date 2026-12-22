import { Component } from '@angular/core';
import { InputText } from '@openng/optimus-ui/inputtext';
import { KeyFilter } from '@openng/optimus-ui/keyfilter';

@Component({
  selector: 'sc-scene-p-keyfilter',
  imports: [InputText, KeyFilter],
  template: `
    <input pInputText pKeyFilter="int" aria-label="Whole numbers" placeholder="Whole numbers" />
    <input pInputText pKeyFilter="alpha" aria-label="Letters" placeholder="Letters" />
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
  `,
})
export class KeyfilterScene {}
