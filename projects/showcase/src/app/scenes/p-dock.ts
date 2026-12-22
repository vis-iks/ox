import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Dock } from '@openng/optimus-ui/dock';

@Component({
  selector: 'sc-scene-p-dock',
  imports: [Dock],
  template: `
    <p-dock [model]="items" position="bottom">
      <ng-template #item let-item><span><i [class]="item.icon" [attr.aria-label]="item.label"></i></span></ng-template>
    </p-dock>
  `,
  styles: `
    :host { display: block; position: relative; height: 8rem; }
    span { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 0.75rem; background: var(--p-primary-color); color: var(--p-primary-contrast-color); }
  `,
})
export class DockScene {
  readonly items: MenuItem[] = [{ label: 'Map', icon: 'pi pi-map' }, { label: 'Calendar', icon: 'pi pi-calendar' }, { label: 'Messages', icon: 'pi pi-comments' }, { label: 'Pictures', icon: 'pi pi-image' }];
}
