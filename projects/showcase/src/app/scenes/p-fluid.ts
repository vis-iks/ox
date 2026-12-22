import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Fluid } from '@openng/optimus-ui/fluid';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-fluid',
  imports: [Button, Fluid, InputText],
  template: `
    <p-fluid>
      <label for="ship">Ship</label>
      <input pInputText id="ship" value="Eider" />
      <label for="captain">Captain</label>
      <input pInputText id="captain" value="Ines Carvalho" />
      <p-button label="Save" />
    </p-fluid>
  `,
  styles: `
    p-fluid { display: grid; gap: 0.5rem; }
    input { margin-bottom: 0.5rem; }
  `,
})
export class FluidScene {}
