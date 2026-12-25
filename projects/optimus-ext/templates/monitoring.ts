import { Component, ElementRef, afterRenderEffect, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { AddDialog } from './monitoring/add-dialog';
import { Alerts } from './monitoring/alerts';
import { AlertsPage } from './monitoring/alerts-page';
import { BoardActions } from './monitoring/board-actions';
import { BoardDialogs } from './monitoring/board-dialogs';
import { BoardView } from './monitoring/board-view';
import { Boards } from './monitoring/boards';
import { BoardsPage } from './monitoring/boards-page';
import { Clock } from './monitoring/clock';
import { Ink } from './monitoring/colours';
import { Current } from './monitoring/current';
import { ACCESS, TEAM } from './monitoring/data';
import { Desk } from './monitoring/desk';
import { ExplorePage } from './monitoring/explore-page';
import { Explorer } from './monitoring/explorer';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './monitoring/jump';
import type { Page } from './monitoring/model';
import { Numbers } from './monitoring/numbers';
import { PanelActions } from './monitoring/panel-actions';
import { PanelEditor } from './monitoring/panel-editor';
import { Face, hrefOf } from './monitoring/parts';
import { Pointer } from './monitoring/pointer';
import { RuleDialog } from './monitoring/rule-dialog';
import { SilenceDialog } from './monitoring/silence-dialog';
import { Sources } from './monitoring/sources';
import { SourcesPage } from './monitoring/sources-page';
import { TipCard } from './monitoring/tip-card';
import { titled } from './monitoring/variables';
import { Wall } from './monitoring/wall';

/**
 * Dashboards over live numbers, exploring them, and alerts, as Grafana does it, with everything working. The numbers
 * are worked out here from the moment itself (`story` and `metrics`), and a small query language asks for them. This
 * file only puts the pages together. Your servers go in `Numbers`, `Boards` and `Alerts`, and `Desk.place` in your
 * router. What you may do depends on who you are: switch at the top right.
 */
@Component({
  selector: 'ox-monitoring-page',
  imports: [AddDialog, AlertsPage, BoardActions, BoardDialogs, BoardView, BoardsPage, Button, ExplorePage, Face, JumpPalette, OX_ACCOUNT_MENU_IMPORTS, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFocusBack, OxNotificationList, OxShortcuts, OxSnackbar, PanelEditor, Popover, RuleDialog, SilenceDialog, SourcesPage, TipCard, Wall],
  providers: [Alerts, Boards, Clock, Current, Desk, Explorer, Ink, Numbers, PanelActions, Pointer, Sources],
  template: `
    @let place = desk.place();
    <ox-app-shell content="bleed">
      <ox-nav-rail oxAppShellNav label="Row Seven">
        <a oxNavRailBrand href="#/boards" (click)="$event.preventDefault(); desk.show('boards')"><i class="pi pi-ticket" aria-hidden="true"></i><span class="ox-nav-rail-hide">Row Seven</span></a>
        @for (page of pages(); track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [badge]="page.id === 'alerts' ? alerts.loud().length : null" [badgeLabel]="alerts.loud().length + ' going off'" [active]="place.page === page.id" (click)="$event.preventDefault(); desk.show(page.id)"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>
          @if (inside()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" [ariaLabel]="back().name" [title]="back().name" (onClick)="desk.go(back().place)" /> } @else { <i [class]="page().icon" aria-hidden="true"></i> }
          <h1 [class.tight]="!!board() && (current.editing() || current.dirty())">{{ title() }}</h1>
          @if (board(); as own) { <p-button class="star" size="small" [severity]="boards.isStarred(own.id) ? 'warn' : 'secondary'" [text]="true" [rounded]="true" [icon]="boards.isStarred(own.id) ? 'pi pi-star-fill' : 'pi pi-star'" [ariaLabel]="boards.isStarred(own.id) ? 'Take the star off' : 'Star'" (onClick)="boards.star(own.id)" /> }
        </div>
        <div oxAppBarActions>
          @if (board()) { <ox-monitoring-board-actions /> }
          @else if (place.page === 'boards' && desk.edits()) { <p-button size="small" icon="pi pi-plus" label="New dashboard" (onClick)="desk.adding.set('')" /> }
          @else if (place.page === 'alerts' && !place.rule && desk.edits()) {
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-bell-slash" label="New silence" (onClick)="alerts.silencing.set({})" />
            <p-button size="small" icon="pi pi-plus" label="New rule" (onClick)="alerts.editing.set({})" />
          }
          @else if (place.page === 'sources') { <p-button size="small" icon="pi pi-plus" label="New data source" (onClick)="sources()?.add()" /> }
        </div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="desk.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-inbox" [badge]="desk.unread()" [attr.aria-label]="desk.unread() ? 'Notifications, ' + desk.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
        <ox-account-menu oxAppBarEnd [name]="desk.me().name" [detail]="access[desk.me().access]" [label]="'You are ' + desk.me().name + '. Look as somebody else'">
          <ng-template oxAccountMenuButton><ox-monitoring-face [id]="desk.viewer()" /></ng-template>
          <div oxAccountMenuGroup>
            <p class="as">Look as somebody else</p>
            @for (own of others(); track own.id) { <button type="button" oxAccountMenuItem icon="pi pi-eye" [label]="own.name" [value]="names[own.access]" (click)="desk.become(own.id)"></button> }
          </div>
        </ox-account-menu>
      </ox-app-bar>
      <div #main class="page" tabindex="-1">
        @switch (place.page) {
          @case ('boards') { @if (place.view === 'edit' && desk.edits()) { <ox-monitoring-panel-editor /> } @else if (place.board) { <ox-monitoring-board /> } @else { <ox-monitoring-boards /> } }
          @case ('explore') { <ox-monitoring-explore /> }
          @case ('alerts') { <ox-monitoring-alerts /> }
          @case ('sources') { <ox-monitoring-sources /> }
        }
      </div>
    </ox-app-shell>
    <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="desk.read([$event.id])" (onMarkUnread)="desk.read([$event.id], false)" (onMarkAllRead)="desk.read()" /></div></p-popover>
    <ox-monitoring-jump />
    <ox-monitoring-board-dialogs />
    @if (desk.edits()) { <ox-monitoring-add /><ox-monitoring-rule /><ox-monitoring-silence /> }
    @if (desk.playing()) { <ox-monitoring-wall /> }
    <ox-monitoring-tip />
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-popover { display: contents; }
    /* A long name gives way to what you can do. */
    [oxAppBarTitle] { flex-shrink: 1; overflow: hidden; }
    .page { position: relative; container-type: inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 0 1rem 1rem; overflow: auto; outline: none; }
    .as { margin: 0; padding: 0.375rem 0.75rem 0.125rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    /* The buttons to change a dashboard leave no room for its name on a phone: it is still read out. */
    @media (max-width: 40rem) { :is(.keys, .star) { display: none; } .tight { position: absolute; clip-path: inset(50%); } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class MonitoringPage {
  protected readonly alerts = inject(Alerts);
  protected readonly boards = inject(Boards);
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);
  private readonly actions = inject(PanelActions);
  protected readonly shortcuts = SHORTCUTS;
  protected readonly access = ACCESS;
  protected readonly names = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' } as const;
  protected readonly others = computed(() => TEAM.slice(0, 3).filter(({ id }) => id !== this.desk.viewer()));
  protected readonly pages = computed(() => PAGES.filter(({ id }) => this.desk.sees(id)));
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.desk.place().page) ?? PAGES[0]);
  protected readonly board = computed(() => (this.desk.place().page === 'boards' ? this.current.board() : null));
  /** One thing is open: a dashboard, a panel, a rule. */
  protected readonly inside = computed(() => { const { board, rule } = this.desk.place(); return !!(board || rule); });
  protected readonly title = computed(() => { const { panel } = this.desk.place(); const own = this.board(); return own ? (panel ? `${own.title}: ${titled(this.current.panel(panel.split('~')[0])?.title ?? '', this.current.values())}` : own.title) : (this.alerts.rule(this.desk.place().rule)?.name ?? this.page().name); });
  /** Where the arrow in the bar goes. */
  protected readonly back = computed(() => {
    const { page, board, panel } = this.desk.place();
    return panel ? { name: 'Back to the dashboard', place: { page, board } } : { name: `Back to ${this.page().name.toLowerCase()}`, place: page === 'alerts' ? { page, tab: 'rules' as const } : { page } };
  });
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.desk.notices().map(({ id, title, body, at, read, icon, place }) => ({ id, title, body, href: hrefOf(place), time: at, read, icon })));
  protected readonly sources = viewChild(SourcesPage);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g` or `t`: the next key says what. */
  private readonly began = signal<{ readonly key: string; readonly at: number }>({ key: '', at: 0 });

  constructor() {
    // Another place starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { page, board, panel, view, rule } = this.desk.place();
      const now = [page, board, panel, view, rule].join('/');
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
    effect(() => { const id = this.current.id(); if (id) untracked(() => this.boards.seen(id)); });
  }

  protected openNotice(id: string): void {
    this.desk.read([id]);
    const notice = this.desk.notices().find((own) => own.id === id);
    if (notice) this.desk.go(notice.place);
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.desk.searching.set(true);
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && this.board() && this.desk.edits()) {
      event.preventDefault();
      if (this.current.dirty()) this.current.saving.set(true);
      return;
    }
    if (!isForPage(event)) return;
    const first = Date.now() - this.began().at < 1200 ? this.began().key : '';
    this.began.set({ key: '', at: 0 });
    const page = this.pages().find((own) => own.key === event.key);
    if (first === 'g' && page) this.desk.show(page.id as Page);
    else if (first === 't' && this.time(event.key)) { /* Done. */ }
    else if (event.key === 'g' || event.key === 't') this.began.set({ key: event.key, at: Date.now() });
    else if (event.key === 'r') this.clock.tick();
    else if (event.key === '/') this.main()?.nativeElement.querySelector<HTMLElement>('input[type=search]')?.focus();
    else if (this.board() && (this.actions.key(event.key) || this.onBoard(event.key))) { /* Done. */ }
    else return;
    event.preventDefault();
  }
  private onBoard(key: string): boolean {
    const { board, view } = this.desk.place();
    if (key === 'f') this.boards.star(board!);
    else if (key === 'w') this.desk.playing.set({ playlist: null, at: 0, paused: false });
    else if (key === 'c' && this.desk.edits() && !view) this.current.editing.set(true);
    else if (key === 'Escape' && view) this.desk.place.set({ page: 'boards', board });
    else return false;
    return true;
  }
  private time(key: string): boolean {
    if (key === 'ArrowLeft') this.clock.shift(-1);
    else if (key === 'ArrowRight') this.clock.shift(1);
    else if (key === 'z') this.clock.widen();
    else if (key === 'b') this.clock.back();
    else return false;
    return true;
  }
}
