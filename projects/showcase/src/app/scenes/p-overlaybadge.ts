import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OverlayBadge } from '@openng/optimus-ui/overlaybadge';

@Component({
  selector: 'sc-scene-p-overlaybadge',
  imports: [Avatar, OverlayBadge],
  template: `
    <p-overlaybadge value="2"><i class="pi pi-bell"></i></p-overlaybadge>
    <p-overlaybadge value="4" severity="danger"><p-avatar label="IC" size="large" /></p-overlaybadge>
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 2rem; }
    i { font-size: 1.75rem; }
  `,
})
export class OverlaybadgeScene {}
