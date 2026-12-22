import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { SplitButton } from '@openng/optimus-ui/splitbutton';

@Component({
  selector: 'sc-scene-p-splitbutton',
  imports: [SplitButton],
  template: `
    <p-splitbutton label="Save" icon="pi pi-check" [model]="items" />
  `,
})
export class SplitbuttonScene {
  readonly items: MenuItem[] = [{ label: 'Save as draft', icon: 'pi pi-file' }, { label: 'Save and print', icon: 'pi pi-print' }];
}
