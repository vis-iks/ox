import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Menu } from '@openng/optimus-ui/menu';

@Component({
  selector: 'sc-scene-p-menu',
  imports: [Menu],
  template: `
    <p-menu [model]="items" />
  `,
})
export class MenuScene {
  readonly items: MenuItem[] = [
    { label: 'Booking', items: [{ label: 'Change', icon: 'pi pi-pencil' }, { label: 'Print', icon: 'pi pi-print' }] },
    { label: 'Account', items: [{ label: 'Profile', icon: 'pi pi-user' }, { label: 'Sign out', icon: 'pi pi-sign-out' }] },
  ];
}
