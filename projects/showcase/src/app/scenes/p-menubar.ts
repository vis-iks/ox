import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Menubar } from '@openng/optimus-ui/menubar';

@Component({
  selector: 'sc-scene-p-menubar',
  imports: [Menubar],
  template: `
    <p-menubar [model]="items" />
  `,
})
export class MenubarScene {
  readonly items: MenuItem[] = [
    { label: 'Sailings', icon: 'pi pi-compass', items: [{ label: 'Today' }, { label: 'Timetable' }] },
    { label: 'Bookings', icon: 'pi pi-ticket', items: [{ label: 'New' }, { label: 'Find' }] },
    { label: 'Fleet', icon: 'pi pi-server' },
  ];
}
