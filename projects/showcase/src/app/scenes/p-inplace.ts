import { Component } from '@angular/core';
import { InplaceModule } from '@openng/optimus-ui/inplace';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-inplace',
  imports: [InplaceModule, InputText],
  template: `
    <p-inplace>
      <ng-template #display>Eider, click to rename</ng-template>
      <ng-template #content><input pInputText aria-label="Name" value="Eider" /></ng-template>
    </p-inplace>
  `,
})
export class InplaceScene {}
