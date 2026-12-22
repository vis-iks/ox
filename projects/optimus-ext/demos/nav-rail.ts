import { Component, signal } from '@angular/core';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';

const BOX = '--ox-app-height: 20rem; display: flex; height: 20rem; overflow: hidden; border: 1px solid var(--p-content-border-color)';

/**
 * Basic
 * A link per app on your own `<a>`, with a count; the button at its foot folds it to icons (`[(collapsed)]`). The names stay readable for screen readers.
 */
@Component({
  selector: 'ox-demo-nav-rail-basic',
  imports: [OX_NAV_RAIL_IMPORTS],
  template: `
    <div style="${BOX}">
      <ox-nav-rail label="Apps" [drawerMode]="false" [(collapsed)]="collapsed">
        <a oxNavRailBrand href="#" (click)="$event.preventDefault()"><i class="pi pi-compass" aria-hidden="true"></i><span class="ox-nav-rail-hide">Northstar</span></a>
        <a oxNavItem href="#" icon="pi pi-inbox" label="Mail" [badge]="12" badgeLabel="12 unread" active (click)="$event.preventDefault()"></a>
        <a oxNavItem href="#" icon="pi pi-calendar" label="Calendar" (click)="$event.preventDefault()"></a>
        <button type="button" oxNavItem icon="pi pi-plus" label="Add an app"></button>
      </ox-nav-rail>
    </div>
  `,
})
export class NavRailBasicDemo {
  readonly collapsed = signal(false);
}

/**
 * Your own parts
 * `oxNavItemIcon` is an icon of your own, content after the name goes at the end, and `oxNavRailFoot` sits above the fold button.
 */
@Component({
  selector: 'ox-demo-nav-rail-parts',
  imports: [OX_NAV_RAIL_IMPORTS],
  template: `
    <div style="${BOX}">
      <ox-nav-rail label="Projects" [drawerMode]="false" [collapsible]="false">
        @for (project of projects; track project.name) {
          <a oxNavItem href="#" [label]="project.name" (click)="$event.preventDefault()">
            <span oxNavItemIcon [style]="'width: 0.75rem; height: 0.75rem; border-radius: 50%; background: ' + project.colour"></span>
            <span class="ox-nav-item-badge">{{ project.open }}</span>
          </a>
        }
        <small oxNavRailFoot>3 of 5 GB used</small>
      </ox-nav-rail>
    </div>
  `,
})
export class NavRailPartsDemo {
  readonly projects = [
    { name: 'Website', colour: 'var(--p-sky-500)', open: 4 },
    { name: 'Warehouse', colour: 'var(--p-amber-500)', open: 11 },
  ];
}
