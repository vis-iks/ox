import { Component } from '@angular/core';
import { Fieldset } from '@openng/optimus-ui/fieldset';

@Component({
  selector: 'sc-scene-p-fieldset',
  imports: [Fieldset],
  template: `
    <p-fieldset legend="Contact" [toggleable]="true">
      <p>Harlingen office, open from 08:00 to 18:00.</p>
    </p-fieldset>
  `,
  styles: `
    p { margin: 0; }
  `,
})
export class FieldsetScene {}
