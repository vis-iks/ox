import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';

@Component({
  selector: 'sc-scene-p-contextmenu',
  imports: [ContextMenu],
  template: `
    <div #area>Right-click here</div>
    <p-contextmenu [target]="area" [model]="items" />
  `,
  styles: `
    div { display: grid; place-items: center; height: 6rem; border: 1px dashed var(--p-content-border-color); border-radius: var(--p-content-border-radius); color: var(--p-text-muted-color); }
  `,
})
export class ContextmenuScene {
  readonly items: MenuItem[] = [{ label: 'Copy', icon: 'pi pi-copy' }, { label: 'Rename', icon: 'pi pi-pencil' }];
}
