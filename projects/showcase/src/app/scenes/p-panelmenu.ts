import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { PanelMenu } from '@openng/optimus-ui/panelmenu';

@Component({
  selector: 'sc-scene-p-panelmenu',
  imports: [PanelMenu],
  template: `
    <p-panelmenu [model]="items" />
  `,
})
export class PanelmenuScene {
  readonly items: MenuItem[] = [
    { label: 'Fleet', icon: 'pi pi-server', expanded: true, items: [{ label: 'Eider' }, { label: 'Grutto' }] },
    { label: 'Crew', icon: 'pi pi-users', items: [{ label: 'Rosters' }] },
    { label: 'Settings', icon: 'pi pi-cog' },
  ];
}
