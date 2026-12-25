import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { VIEWERS } from './wiki/data-people';
import { Desk } from './wiki/desk';
import { FormsPage } from './wiki/forms-page';
import { HomePage } from './wiki/home-page';
import { JumpPalette, ROUTES, SHORTCUTS, isForPage } from './wiki/jump';
import { MoveDialog } from './wiki/move-dialog';
import { NewDialog } from './wiki/new-dialog';
import { PageActions } from './wiki/page-actions';
import { PageMenu } from './wiki/page-menu';
import { PagePath } from './wiki/page-path';
import { PageRoute } from './wiki/page-route';
import { Pages } from './wiki/pages';
import { Face, hrefOf } from './wiki/parts';
import { ReportsPage } from './wiki/reports-page';
import { SearchPage } from './wiki/search-page';
import { ShareDialog } from './wiki/share-dialog';
import { Shelf } from './wiki/shelf';
import { SideNav } from './wiki/side-nav';
import { SmallDialogs } from './wiki/small-dialogs';
import { SpacePage } from './wiki/space-page';
import { Talk } from './wiki/talk';
import { TasksPage } from './wiki/tasks-page';
import { Writing } from './wiki/writing';

/**
 * What a company knows, written down together, as Confluence and Notion do it, with everything working: spaces with
 * pages under pages, a full editor with blocks that fill themselves, comments on words, versions to compare and go
 * back to, tasks from every page, templates, search, and who may read and write what. What you see depends on who
 * you are: switch at the top right. This file only puts the parts together. What they show and change is in the
 * stores (`Pages`, `Shelf`, `Writing` and `Talk`): put your API there, and `Desk.place` in your router. `Pages.may`
 * says who may see what; let your server decide the same.
 */
@Component({
  selector: 'ox-wiki-page',
  imports: [Button, Face, FormsPage, HomePage, JumpPalette, MoveDialog, NewDialog, OX_ACCOUNT_MENU_IMPORTS, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OxFocusBack, OxNotificationList, OxShortcuts, OxSnackbar, PageActions, PagePath, PageRoute, Popover, ReportsPage, SearchPage, ShareDialog, SideNav, SmallDialogs, SpacePage, TasksPage],
  providers: [Desk, PageMenu, Pages, Shelf, Talk, Writing],
  template: `
    @let place = desk.place();
    <ox-app-shell content="bleed">
      <ox-wiki-nav oxAppShellNav />
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>@if (doc(); as own) { <ox-wiki-path [doc]="own" /> } @else { <i [class]="route().icon" aria-hidden="true"></i><h1>{{ route().name }}</h1> }</div>
        <div oxAppBarActions>@if (doc(); as own) { @if (!place.mode) { <ox-wiki-page-actions [doc]="own" /> } } @else if (pages.writable().length) { <p-button size="small" icon="pi pi-plus" label="New page" (onClick)="desk.making.set({ space: place.space })" /> }</div>
        <button type="button" oxAppBarEnd oxAppBarButton class="find" icon="pi pi-search" aria-label="Go to a page" title="Go to a page" (click)="desk.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="desk.unread()" [attr.aria-label]="desk.unread() ? 'Notifications, ' + desk.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
        <ox-account-menu oxAppBarEnd [name]="desk.me().name" [detail]="desk.me().role" [label]="'You are ' + desk.me().name + '. Look as somebody else'">
          <ng-template oxAccountMenuButton><ox-wiki-face size="1.75rem" [id]="desk.viewer()" /></ng-template>
          <div oxAccountMenuGroup>
            <p class="as">Look as somebody else</p>
            @for (own of viewers; track own.id) { @if (own.id !== desk.viewer()) { <button type="button" oxAccountMenuItem icon="pi pi-eye" [label]="desk.person(own.id).name" [value]="own.short" (click)="desk.become(own.id)"></button> } }
          </div>
        </ox-account-menu>
      </ox-app-bar>
      <div #main class="page" tabindex="-1" [class.full]="place.route === 'page'">
        @switch (place.route) {
          @case ('home') { <ox-wiki-home /> }
          @case ('page') { <ox-wiki-page-route /> }
          @case ('space') { @if (space(); as own) { <ox-wiki-space [space]="own" /> } }
          @case ('search') { <ox-wiki-search /> }
          @case ('tasks') { <ox-wiki-tasks /> }
          @case ('forms') { <ox-wiki-forms /> }
          @case ('reports') { <ox-wiki-reports /> }
        }
      </div>
    </ox-app-shell>
    <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="desk.read([$event.id])" (onMarkUnread)="desk.read([$event.id], false)" (onMarkAllRead)="desk.read()" /></div></p-popover>
    <ox-wiki-jump />
    <ox-wiki-new />
    <ox-wiki-move />
    <ox-wiki-share />
    <ox-wiki-dialogs />
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-popover { display: contents; }
    .page { position: relative; container-type: inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 1.25rem 1.5rem; overflow: auto; outline: none; }
    .page.full { padding: 0; overflow: hidden; }
    .as { margin: 0; padding: 0.375rem 0.75rem 0.125rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    @media (max-width: 40rem) { .page { padding: 1rem; } .keys, .find { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class WikiPage {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly shortcuts = SHORTCUTS;
  protected readonly viewers = VIEWERS;
  /** The page you are at, as far as you may see it. */
  protected readonly doc = computed(() => {
    const { route, page } = this.desk.place();
    const own = route === 'page' ? this.pages.doc(page) : undefined;
    return own && this.pages.may(own) ? own : null;
  });
  protected readonly space = computed(() => this.pages.mySpaces().find(({ id }) => id === this.desk.place().space) ?? null);
  protected readonly route = computed(() => {
    const { route } = this.desk.place();
    return route === 'space' ? { name: 'Space', icon: 'pi pi-folder-open' } : (ROUTES.find(({ id }) => id === route) ?? { name: 'Page', icon: 'pi pi-file' });
  });
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.desk.news().map(({ id, title, body, at, read, icon, place }) => ({ id, title, body, href: hrefOf(place), time: at, read, icon })));
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  constructor() {
    // Another part of the wiki starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { route, space } = this.desk.place();
      const now = [route, space].join('/');
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
  }

  protected openNotice(id: string): void {
    this.desk.read([id]);
    const notice = this.desk.news().find((own) => own.id === id);
    if (!notice) return;
    if (notice.place.remark) this.desk.side.set('talk');
    this.desk.go(notice.place);
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.desk.searching.set(true);
    }
    if (!isForPage(event)) return;
    const route = ROUTES.find((own) => own.key === event.key);
    const doc = this.desk.place().mode ? null : this.doc();
    if (Date.now() - this.going() < 1200 && route) this.desk.show(route.id);
    else if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === 'n' && this.pages.writable().length) this.desk.making.set({ space: this.desk.place().space ?? doc?.space });
    else if (event.key === '/') this.desk.show('search');
    else if (doc && event.key === 'e' && doc.state === 'live' && this.pages.may(doc, 'write')) this.desk.page(doc.id, { mode: 'write' });
    else if (doc && event.key === 'c') this.desk.side.update((side) => (side === 'talk' ? null : 'talk'));
    else if (doc && event.key === 'h') this.desk.page(doc.id, { mode: 'history' });
    else if (doc && event.key === 'f') this.desk.star(doc.id);
    else if (doc && event.key === 'Escape' && this.desk.place().beside) this.desk.beside(undefined);
    else if (doc && event.key === 'Escape' && this.desk.side()) this.desk.side.set(null);
    else return;
    if (event.key !== 'g') this.going.set(0);
    event.preventDefault();
  }
}
