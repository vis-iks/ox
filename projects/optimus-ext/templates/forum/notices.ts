import { Component, computed, inject, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FormsModule } from '@angular/forms';
import { OxNotificationList, type NotificationItem } from 'optimus-ext/notification-list';
import type { NoticeKind } from './model';
import { NOTICES } from './parts';
import { ME } from './people';
import { Forum } from './store';

const FILTERS: readonly { readonly label: string; readonly kinds: readonly NoticeKind[] | null }[] = [
  { label: 'All', kinds: null },
  { label: 'Replies', kinds: ['reply', 'mention', 'quote', 'solution'] },
  { label: 'Likes', kinds: ['like', 'badge'] },
  { label: 'Messages', kinds: ['message'] },
];

/** What happened to you, by kind. */
@Component({
  selector: 'ox-forum-notices',
  imports: [Button, FormsModule, OxNotificationList, SelectButton],
  template: `
    <header>
      <strong>Notifications</strong>
      <p-button size="small" severity="secondary" [text]="true" label="Mark all as read" [disabled]="!forum.unreadNotices()" (onClick)="forum.readNotices()" />
    </header>
    <p-selectbutton size="small" [options]="filters" optionLabel="label" [allowEmpty]="false" ariaLabel="Kind" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
    <div class="list"><ox-notification-list [showHeader]="false" [items]="items()" (onOpen)="open($event.item)" (onMarkRead)="forum.readNotices($event.id)" /></div>
  `,
  styles: `
    :host { display: grid; gap: 0.5rem; width: 24rem; max-width: calc(100vw - 4rem); }
    header { display: flex; align-items: center; justify-content: space-between; }
    .list { max-height: min(28rem, 60vh); overflow-y: auto; }
  `,
})
export class Notices {
  protected readonly forum = inject(Forum);
  readonly onDone = output<void>();
  protected readonly filters = [...FILTERS];
  protected readonly filter = signal(FILTERS[0]);
  protected readonly items = computed<readonly NotificationItem[]>(() =>
    this.forum.notices().filter((notice) => this.filter().kinds?.includes(notice.kind) ?? true).map((notice) => ({
      id: notice.id,
      title: `${notice.who} ${NOTICES[notice.kind].text}`,
      body: notice.text,
      source: NOTICES[notice.kind].label,
      time: new Date(notice.at).toISOString(),
      read: notice.read,
      icon: NOTICES[notice.kind].icon,
      severity: notice.kind === 'solution' ? 'success' as const : 'secondary' as const,
    })),
  );

  protected open(item: NotificationItem): void {
    const notice = this.forum.notices().find((own) => own.id === item.id);
    this.forum.readNotices(item.id);
    if (notice?.topic) this.forum.go({ page: 'topic', id: notice.topic, post: notice.post });
    else this.forum.go({ page: 'user', name: ME, tab: 'badges' });
    this.onDone.emit();
  }
}
