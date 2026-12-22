import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';

@Component({
  selector: 'sc-scene-p-drawer',
  imports: [Button, Drawer],
  template: `
    <p-button label="Open drawer" (onClick)="open.set(true)" />
    <p-drawer header="Filters" position="right" [(visible)]="open">Choose which sailings to show.</p-drawer>
  `,
})
export class DrawerScene {
  readonly open = signal(false);
}
