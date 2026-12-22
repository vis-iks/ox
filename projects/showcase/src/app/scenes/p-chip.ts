import { Component } from '@angular/core';
import { Chip } from '@openng/optimus-ui/chip';

@Component({
  selector: 'sc-scene-p-chip',
  imports: [Chip],
  template: `
    <p-chip label="Bicycle" icon="pi pi-tag" />
    <p-chip label="2 adults" [removable]="true" />
    <p-chip label="Return" />
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  `,
})
export class ChipScene {}
