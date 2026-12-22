import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { SpeedDial } from '@openng/optimus-ui/speeddial';

@Component({
  selector: 'sc-scene-p-speeddial',
  imports: [SpeedDial],
  template: `
    <p-speeddial [model]="items" direction="right" [visible]="true" />
  `,
  styles: `
    :host { display: block; position: relative; height: 3rem; }
  `,
})
export class SpeeddialScene {
  readonly items: MenuItem[] = [{ label: 'Edit', icon: 'pi pi-pencil' }, { label: 'Share', icon: 'pi pi-share-alt' }, { label: 'Delete', icon: 'pi pi-trash' }];
}
