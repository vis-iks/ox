import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputGroupAddon } from '@openng/optimus-ui/inputgroupaddon';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-inputgroup',
  imports: [Button, InputGroup, InputGroupAddon, InputText],
  template: `
    <p-inputgroup>
      <p-inputgroup-addon><i class="pi pi-user"></i></p-inputgroup-addon>
      <input pInputText aria-label="Name" placeholder="Name" />
    </p-inputgroup>
    <p-inputgroup>
      <input pInputText aria-label="Discount code" placeholder="Discount code" />
      <p-button label="Apply" />
    </p-inputgroup>
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
  `,
})
export class InputgroupScene {}
