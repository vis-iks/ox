import { Component } from '@angular/core';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-iconfield',
  imports: [IconField, InputIcon, InputText],
  template: `
    <p-iconfield>
      <p-inputicon class="pi pi-search" />
      <input pInputText aria-label="Search" placeholder="Search" />
    </p-iconfield>
    <p-iconfield>
      <input pInputText aria-label="Email" value="crew@example.com" />
      <p-inputicon class="pi pi-envelope" />
    </p-iconfield>
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
    input { width: 100%; box-sizing: border-box; }
  `,
})
export class IconfieldScene {}
