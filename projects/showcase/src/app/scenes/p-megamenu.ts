import { Component } from '@angular/core';
import type { MegaMenuItem } from '@openng/optimus-ui/api';
import { MegaMenu } from '@openng/optimus-ui/megamenu';

@Component({
  selector: 'sc-scene-p-megamenu',
  imports: [MegaMenu],
  template: `
    <p-megamenu [model]="items" />
  `,
})
export class MegamenuScene {
  readonly items: MegaMenuItem[] = [
    { label: 'Islands', icon: 'pi pi-map', items: [[{ label: 'West', items: [{ label: 'Texel' }, { label: 'Vlieland' }] }], [{ label: 'East', items: [{ label: 'Ameland' }, { label: 'Schiermonnikoog' }] }]] },
    { label: 'Tickets', icon: 'pi pi-ticket', items: [[{ label: 'People', items: [{ label: 'Single' }, { label: 'Return' }] }], [{ label: 'Extras', items: [{ label: 'Bicycle' }, { label: 'Car' }] }]] },
  ];
}
