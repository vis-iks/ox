import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ButtonGroup } from '@openng/optimus-ui/buttongroup';

@Component({
  selector: 'sc-scene-p-buttongroup',
  imports: [Button, ButtonGroup],
  template: `
    <p-buttongroup>
      <p-button label="Save" icon="pi pi-check" />
      <p-button label="Print" icon="pi pi-print" />
      <p-button label="Delete" icon="pi pi-trash" />
    </p-buttongroup>
  `,
})
export class ButtongroupScene {}
