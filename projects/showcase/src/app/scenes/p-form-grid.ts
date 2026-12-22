import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Fluid } from '@openng/optimus-ui/fluid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';

@Component({
  selector: 'sc-scene-p-form-grid',
  imports: [Fluid, FormsModule, InputText, Select, Textarea],
  template: `
    <p-fluid>
      <div><label for="first">First name</label><input pInputText id="first" value="Noor" /></div>
      <div><label for="last">Last name</label><input pInputText id="last" value="Bakker" /></div>
      <div class="wide"><label for="note">Note</label><textarea pTextarea id="note" rows="2">Travels with a wheelchair.</textarea></div>
      <div><label for="route">Route</label><p-select inputId="route" [options]="routes" [(ngModel)]="route" /></div>
      <div><label for="phone">Phone</label><input pInputText id="phone" value="0517 555 010" /></div>
    </p-fluid>
  `,
  styles: `
    p-fluid { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 1rem; }
    p-fluid > div { display: grid; gap: 0.375rem; }
    .wide { grid-column: 1 / -1; }
  `,
})
export class FormGridScene {
  readonly routes = ['Vlieland', 'Terschelling', 'Ameland'];
  readonly route = signal('Vlieland');
}
