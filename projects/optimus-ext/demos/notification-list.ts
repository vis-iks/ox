import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { type NotificationItem, OxNotificationEmpty, OxNotificationItem, OxNotificationList } from 'optimus-ext/notification-list';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const HOUR = 3_600_000;
const iso = (hoursAgo: number): string => new Date(NOW - hoursAgo * HOUR).toISOString();

const ITEMS: readonly NotificationItem[] = [
  { id: 'deploy', title: 'Deploy to production failed', body: 'Step "migrate" exited with code 1 after 42 seconds.', time: iso(1), read: false, source: 'Pipelines', severity: 'danger', severityLabel: 'Critical', href: '#deploy' },
  { id: 'review', title: 'Ada asked for your review', body: 'Pull request 482: Faster search index.', time: iso(3), read: false, source: 'Code', severity: 'info', severityLabel: 'Info', href: '#review' },
  { id: 'backup', title: 'Nightly backup finished', time: iso(30), read: true, source: 'Storage', severity: 'success', severityLabel: 'Done' },
  { id: 'quota', title: 'Storage is 91% full', body: 'Free some space or ask an admin for a larger plan.', time: iso(100), read: false, source: 'Storage', severity: 'warn', severityLabel: 'Warning' },
];

/**
 * Basic
 * Newest first under Today, Yesterday and Earlier. The list is controlled: you own the read state and what the events do; a title with an `href` is a real link and `onOpen` reports the click.
 */
@Component({
  selector: 'ox-demo-notification-list-basic',
  imports: [OxNotificationList],
  template: `
    <ox-notification-list
      [items]="items()"
      [now]="now"
      (onMarkRead)="setRead($event, true)"
      (onMarkUnread)="setRead($event, false)"
      (onMarkAllRead)="readAll()"
    />
  `,
})
export class NotificationListBasicDemo {
  readonly now = NOW;
  readonly items = signal(ITEMS);

  setRead(item: NotificationItem, read: boolean): void {
    this.items.update((items) => items.map((own) => (own.id === item.id ? { ...own, read } : own)));
  }

  readAll(): void {
    this.items.update((items) => items.map((own) => ({ ...own, read: true })));
  }
}

/**
 * One list
 * `grouped` off shows a single newest-first list, and `showHeader` off leaves out the count and "mark all read" (a popover that has its own).
 */
@Component({
  selector: 'ox-demo-notification-list-flat',
  imports: [OxNotificationList],
  template: `<ox-notification-list [items]="items" [now]="now" [grouped]="false" [showHeader]="false" />`,
})
export class NotificationListFlatDemo {
  readonly now = NOW;
  readonly items = ITEMS;
}

/**
 * State
 * `stateTemplate` (or `oxNotificationState`) stands in place of the list while it loads or when it fails; the header stays. `oxNotificationEmpty` replaces the text for no notifications.
 */
@Component({
  selector: 'ox-demo-notification-list-state',
  imports: [OxNotificationList, OxNotificationEmpty, ButtonModule],
  template: `
    <ng-template #failedState>
      <p role="alert">Could not load notifications.</p>
      <p-button label="Try again" size="small" severity="secondary" (onClick)="failed.set(false)" />
    </ng-template>
    <ox-notification-list [items]="failed() ? [] : items" [now]="now" [stateTemplate]="failed() ? failedState : null">
      <ng-template oxNotificationEmpty>
        <p>You are all caught up.</p>
      </ng-template>
    </ox-notification-list>
    <p-button label="Fail again" size="small" severity="secondary" (onClick)="failed.set(true)" />
  `,
})
export class NotificationListStateDemo {
  readonly now = NOW;
  readonly items = ITEMS;
  readonly failed = signal(true);
}

/**
 * Template
 * `oxNotificationItem` draws the text of a row (here a compact one-liner with a badge); the row, the unread dot and the read toggle stay, and `open` reports the click.
 */
@Component({
  selector: 'ox-demo-notification-list-template',
  imports: [OxNotificationList, OxNotificationItem],
  template: `
    <ox-notification-list [items]="items" [now]="now">
      <ng-template oxNotificationItem let-view>
        <strong style="margin-inline-end: 0.5rem">{{ view.item.source }}</strong>
        <a [attr.href]="view.href" (click)="view.open($event)">{{ view.item.title }}</a>
        <small> · {{ view.time }}</small>
      </ng-template>
    </ox-notification-list>
  `,
})
export class NotificationListTemplateDemo {
  readonly now = NOW;
  readonly items = ITEMS;
}
