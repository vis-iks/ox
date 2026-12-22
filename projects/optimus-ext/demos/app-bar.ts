import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';

/**
 * Basic
 * The page's name, tabs and buttons, and at the end what is always there. The tabs are your own links; `oxAppBarButton` is a round icon button with a count.
 */
@Component({
  selector: 'ox-demo-app-bar-basic',
  imports: [Button, OX_APP_BAR_IMPORTS],
  template: `
    <ox-app-bar>
      <div oxAppBarTitle><i class="pi pi-inbox" aria-hidden="true"></i><h2>Mail</h2></div>
      <nav oxAppBarTabs aria-label="Views">
        @for (name of views; track name) {
          <a href="#" [attr.aria-current]="name === current() ? 'page' : null" (click)="$event.preventDefault(); current.set(name)">{{ name }}</a>
        }
      </nav>
      <div oxAppBarActions><p-button icon="pi pi-pencil" label="Write" size="small" /></div>
      <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search"></button>
      <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="7" aria-label="Notifications, 7 unread"></button>
    </ox-app-bar>
  `,
})
export class AppBarBasicDemo {
  readonly views = ['Inbox', 'Sent', 'Drafts'];
  readonly current = signal('Inbox');
}

/**
 * Many tabs
 * Tabs that do not fit get a row of their own under the name. `oxAppBarSections` are the app's own parts, before the page's tabs.
 */
@Component({
  selector: 'ox-demo-app-bar-tabs',
  imports: [OX_APP_BAR_IMPORTS],
  template: `
    <ox-app-bar style="max-width: 34rem">
      <div oxAppBarTitle><h2>Organisation</h2></div>
      <nav oxAppBarSections aria-label="Parts"><a href="#" class="active">People</a><a href="#">Places</a></nav>
      <nav oxAppBarTabs aria-label="Views">
        @for (name of views; track name) {
          <a href="#" [class.active]="name === 'Everyone'" (click)="$event.preventDefault()">{{ name }}</a>
        }
      </nav>
    </ox-app-bar>
  `,
})
export class AppBarTabsDemo {
  readonly views = ['Everyone', 'Departments', 'Roles', 'Access requests', 'Invitations'];
}
