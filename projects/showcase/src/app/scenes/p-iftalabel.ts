import { Component } from '@angular/core';
import { IftaLabel } from '@openng/optimus-ui/iftalabel';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-iftalabel',
  imports: [IftaLabel, InputText],
  template: `
    <p-iftalabel>
      <input pInputText id="ship" value="Scholekster" />
      <label for="ship">Ship</label>
    </p-iftalabel>
  `,
  styles: `
    input { width: 100%; box-sizing: border-box; }
  `,
})
export class IftalabelScene {}
