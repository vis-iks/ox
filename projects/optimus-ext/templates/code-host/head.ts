import { Component, computed, inject } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxKbd } from 'optimus-ext/kbd';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxShortcuts, shortcutKeyLabel } from 'optimus-ext/shortcuts';
import { Jump, SHORTCUTS } from './jump-state';
import { LOOK } from './look';
import type { Tab } from './model';
import { Go } from './parts';
import { Repo } from './repo';
import { Runs, isBusy } from './runs';
import { Topics } from './topics';

/** The top of every page: the name, who follows it, what is new for you, and the tabs. */
@Component({
  selector: 'ox-code-host-head',
  imports: [Badge, Button, Go, Menu, OxFocusBack, OxKbd, OxNotificationList, OxShortcuts, Popover, TabsModule, Tag],
  template: `
    <div class="line top">
      <i class="pi muted book" [class]="repo.secret() ? 'pi-lock' : 'pi-book'" aria-hidden="true"></i>
      <h1 class="cut"><span class="muted owner">{{ repo.owner }} / </span><a class="link" [oxGo]="{ tab: 'code' }">{{ repo.name() }}</a></h1>
      <p-tag severity="secondary" [rounded]="true" [value]="repo.secret() ? 'Private' : 'Public'" />
      <span class="grow"></span>
      <button type="button" class="search muted" (click)="jump.open()"><i class="pi pi-search" aria-hidden="true"></i><span class="grow">Search or go to</span><ox-kbd [keys]="keys" /></button>
      <span class="line acts">
        <p-button size="small" severity="secondary" [text]="true" [icon]="repo.watching() === 'none' ? 'pi pi-eye-slash' : 'pi pi-eye'" [label]="'' + repo.watchers()" [ariaLabel]="'Watch, ' + repo.watchers() + ' people do'" [title]="'You hear about ' + hears()" (onClick)="menu.toggle($event)" />
        <p-menu #menu [popup]="true" appendTo="body" [model]="watch()" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-clone" [label]="'' + repo.forks()" [ariaLabel]="(repo.forked() ? 'You have a fork, ' : 'Fork, ') + repo.forks() + ' people have one'" [title]="repo.forked() ? 'You have a fork' : 'Fork'" (onClick)="fork()" />
        <p-button size="small" severity="secondary" [text]="true" [icon]="repo.starred() ? 'pi pi-star-fill' : 'pi pi-star'" [class.starred]="repo.starred()" [label]="repo.stars().toLocaleString('en')" [ariaLabel]="(repo.starred() ? 'Take the star back, ' : 'Star, ') + repo.stars() + ' people did'" [title]="repo.starred() ? 'Starred' : 'Star'" (onClick)="repo.starred.set(!repo.starred())" />
        <span class="bell">
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-bell" [ariaLabel]="unread() ? 'Notifications, ' + unread() + ' new' : 'Notifications'" title="Notifications" (onClick)="news.toggle($event)" />
          @if (unread()) { <p-badge severity="danger" [value]="unread()" aria-hidden="true" /> }
        </span>
        <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="news.hide(); open($event.item)" (onMarkRead)="repo.read([$event.id])" (onMarkUnread)="repo.read([$event.id], false)" (onMarkAllRead)="repo.read()" /></div></p-popover>
        <ox-shortcuts class="help" [shortcuts]="shortcuts" />
      </span>
    </div>
    <p-tabs [value]="repo.place().tab" scrollable>
      <p-tablist>
        @for (tab of tabs(); track tab.id) { <p-tab [value]="tab.id" (click)="repo.show(tab.id)"><i [class]="tab.icon" aria-hidden="true"></i>{{ tab.name }}@if (tab.count) { <p-badge severity="secondary" [value]="tab.count" /> }@if (tab.busy) { <i class="pi pi-spinner pi-spin small" aria-hidden="true"></i> }</p-tab> }
      </p-tablist>
    </p-tabs>
  `,
  styles: [
    LOOK,
    `
      :host { display: block; border-bottom: 1px solid var(--p-content-border-color); }
      .top { padding: 0.75rem 1.5rem 0.25rem; }
      h1 { margin: 0; font-size: 1.125rem; font-weight: 600; }
      .owner { font-weight: 400; }
      .search { display: flex; align-items: center; gap: 0.625rem; box-sizing: border-box; width: 16rem; height: 2.25rem; padding: 0 0.5rem 0 0.75rem; border: 1px solid var(--p-inputtext-border-color); border-radius: var(--p-inputtext-border-radius); background: var(--p-inputtext-background); font: inherit; font-size: 0.875rem; text-align: start; cursor: pointer; }
      .search:hover { border-color: var(--p-inputtext-hover-border-color); }
      .search:focus-visible { outline: 1px solid var(--p-focus-ring-color); outline-offset: 1px; }
      .acts { flex: none; gap: 0; }
      .starred { --p-button-text-secondary-color: var(--p-yellow-500); }
      .bell { position: relative; }
      .bell p-badge { position: absolute; inset: -0.125rem -0.125rem auto auto; pointer-events: none; --p-badge-min-width: 1.125rem; --p-badge-height: 1.125rem; --p-badge-font-size: 0.6875rem; }
      .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
      p-tabs { --p-tabs-tab-padding: 0.75rem 0.875rem; --p-tabs-tablist-border-width: 0; padding-inline: 0.625rem; }
      p-tab { display: inline-flex; align-items: center; gap: 0.5rem; }
      p-tab > i { color: var(--p-text-muted-color); }
      @media (max-width: 60rem) { .search { width: 2.25rem; padding: 0; justify-content: center; border-color: transparent; background: none; } .search > :not(i) { display: none; } }
      @media (max-width: 40rem) { .top { padding-inline: 1rem 0.5rem; gap: 0.375rem; } .owner, .book, .help, .acts > p-button { display: none; } p-tabs { padding-inline: 0.125rem; } }
    `,
  ],
})
export class Head {
  protected readonly repo = inject(Repo);
  protected readonly jump = inject(Jump);
  protected readonly shortcuts = SHORTCUTS;
  protected readonly keys = [shortcutKeyLabel('Mod'), 'K'];
  private readonly topics = inject(Topics);
  private readonly runs = inject(Runs);
  protected readonly unread = computed(() => this.repo.notices().filter((notice) => !notice.read).length);
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.repo.notices().map(({ id, title, body, at, read, icon, author }) => ({ id, title, body, time: at, read, icon, source: this.repo.person(author).name, severity: icon.includes('times') ? 'danger' : 'info' })));
  protected readonly tabs = computed<readonly { readonly id: Tab; readonly name: string; readonly icon: string; readonly count?: number; readonly busy?: boolean }[]>(() => [
    { id: 'code', name: 'Code', icon: 'pi pi-code' },
    { id: 'issues', name: 'Issues', icon: 'pi pi-circle', count: this.topics.issues().filter(({ state }) => state === 'open').length },
    { id: 'pulls', name: 'Pull requests', icon: 'pi pi-arrow-right-arrow-left', count: this.topics.pulls().filter(({ state }) => state === 'open').length },
    { id: 'runs', name: 'Runs', icon: 'pi pi-play-circle', busy: this.runs.all().slice(0, 10).some(isBusy) },
    { id: 'insights', name: 'Insights', icon: 'pi pi-chart-bar' },
    { id: 'settings', name: 'Settings', icon: 'pi pi-cog' },
  ]);
  protected readonly hears = computed(() => ({ all: 'everything here', mine: 'what you take part in', none: 'nothing here' })[this.repo.watching()]);
  protected readonly watch = computed(() => {
    const own = (id: 'all' | 'mine' | 'none', label: string) => ({ label, icon: this.repo.watching() === id ? 'pi pi-check-circle' : 'pi pi-circle', command: () => this.repo.watching.set(id) });
    return [own('all', 'Everything'), own('mine', 'What I take part in'), own('none', 'Nothing')];
  });

  protected fork(): void {
    this.repo.forked.update((forked) => !forked);
    this.repo.say(this.repo.forked() ? `You have your own copy: robin/${this.repo.name()}` : 'Your copy is gone', () => this.repo.forked.update((forked) => !forked));
  }
  protected open(item: NotificationItem): void {
    this.repo.read([item.id]);
    const notice = this.repo.notices().find(({ id }) => id === item.id);
    if (notice) this.repo.go(notice.place);
  }
}
