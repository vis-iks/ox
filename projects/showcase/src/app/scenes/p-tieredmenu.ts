import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { TieredMenu } from '@openng/optimus-ui/tieredmenu';

@Component({
  selector: 'sc-scene-p-tieredmenu',
  imports: [TieredMenu],
  template: `
    <p-tieredmenu [model]="items" />
  `,
})
export class TieredmenuScene {
  readonly items: MenuItem[] = [
    { label: 'Export', icon: 'pi pi-download', items: [{ label: 'PDF' }, { label: 'Spreadsheet' }] },
    { label: 'Share', icon: 'pi pi-share-alt', items: [{ label: 'Link' }, { label: 'Email' }] },
    { label: 'Delete', icon: 'pi pi-trash' },
  ];
}
