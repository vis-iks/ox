import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';

@Component({
  selector: 'sc-scene-p-popover',
  imports: [Button, Popover],
  template: `
    <p-button label="Share" icon="pi pi-share-alt" (onClick)="menu.toggle($event)" />
    <p-popover #menu>Anyone with the link can see this booking.</p-popover>
  `,
})
export class PopoverScene {}
