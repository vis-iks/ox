import { Component, ElementRef, afterRenderEffect, computed, effect, inject, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { SplitButton } from '@openng/optimus-ui/splitbutton';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { Account } from './passwords/account';
import { Acts } from './passwords/acts';
import { AgainDialog } from './passwords/again-dialog';
import { BrowserPage } from './passwords/browser-page';
import { CheckPage } from './passwords/check-page';
import { Checks } from './passwords/checks';
import { Clip } from './passwords/clip';
import { Clock } from './passwords/clock';
import { Filters } from './passwords/filters';
import { FixDialog } from './passwords/fix-dialog';
import { FolderDialog } from './passwords/folder-dialog';
import { Frame } from './passwords/frame';
import { HelpPage } from './passwords/help-page';
import { Helping } from './passwords/helping';
import { ItemDialog } from './passwords/item-dialog';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './passwords/jump';
import { LargeDialog } from './passwords/large-dialog';
import { Lock } from './passwords/lock';
import { LockScreen } from './passwords/lock-screen';
import { MakePage } from './passwords/make-page';
import { Maker } from './passwords/maker';
import type { Page } from './passwords/model';
import { MoveDialog } from './passwords/move-dialog';
import { KINDS, KIND_IDS } from './passwords/names';
import { Face, hrefOf } from './passwords/parts';
import { Safe } from './passwords/safe';
import { SendPage } from './passwords/send-page';
import { Sending } from './passwords/sending';
import { SettingsPage } from './passwords/settings-page';
import { SharePage } from './passwords/share-page';
import { Sharing } from './passwords/sharing';
import { VaultPage } from './passwords/vault-page';

/**
 * A password manager for a person, a family and a small company, as Bitwarden and Vaultwarden do it, with
 * everything working. This file only puts the pages together. What they show and change is in the stores (`safe`,
 * `sharing`, `sending`, `helping`, `account` and `lock`): put your API there, and `Frame.place` in your router.
 *
 * **It keeps nothing safe.** The vault is a plain list in memory and nothing in it is encrypted. A real one gets the
 * vault locked from the server, makes the key from the main password in the browser and opens it there; `lock.ts` says
 * where that belongs, and `seal.ts` does it for one file. The codes, the random and the sealed file are real.
 */
@Component({
  selector: 'ox-passwords-page',
  imports: [AgainDialog, BrowserPage, Button, CheckPage, Face, FixDialog, FolderDialog, HelpPage, ItemDialog, JumpPalette, LargeDialog, LockScreen, MakePage, MoveDialog, OX_ACCOUNT_MENU_IMPORTS, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFocusBack, OxNotificationList, OxShortcuts, OxSnackbar, Popover, SendPage, SettingsPage, SharePage, SplitButton, VaultPage],
  providers: [Account, Acts, Checks, Clip, Clock, Filters, Frame, Helping, Lock, Maker, Safe, Sending, Sharing],
  template: `
    @if (lock.door() !== 'open') { <ox-passwords-door role="main" /> }
    @else {
      @let place = frame.place();
      <ox-app-shell content="bleed">
        <ox-nav-rail oxAppShellNav label="Latchkey">
          <a oxNavRailBrand href="#/vault" (click)="$event.preventDefault(); frame.see('all')"><i class="pi pi-key" aria-hidden="true"></i><span class="ox-nav-rail-hide">Latchkey</span></a>
          @for (page of pages; track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [badge]="badge(page.id)" [active]="place.page === page.id" (click)="$event.preventDefault(); frame.show(page.id)"></a> }
        </ox-nav-rail>
        <ox-app-bar oxAppShellBar>
          <div oxAppBarTitle><i [class]="page().icon" aria-hidden="true"></i><h1>{{ page().name }}</h1></div>
          <div oxAppBarActions>
            @if (place.page === 'vault') { <p-splitbutton size="small" icon="pi pi-plus" label="Add" appendTo="body" expandAriaLabel="Add something else" [model]="adds" (onClick)="add()" /> }
          </div>
          @if (clip.now(); as held) { <p-button oxAppBarEnd class="held" size="small" severity="secondary" [outlined]="true" icon="pi pi-clipboard" [label]="held.left + ' s'" [ariaLabel]="held.what + ' is on the clipboard for ' + held.left + ' more seconds. Empty it now'" [title]="held.what + ' is on the clipboard. Press to empty it now'" (onClick)="clip.clear()" /> }
          <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="frame.searching.set(true)"></button>
          <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="frame.unread()" [attr.aria-label]="frame.unread() ? 'Notifications, ' + frame.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
          <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
          <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-lock" aria-label="Lock" title="Lock (Shift L)" (click)="lock.lock()"></button>
          <ox-account-menu oxAppBarEnd [name]="account.name()" [detail]="account.email()" [label]="'You are ' + account.name() + '. Your account'">
            <ng-template oxAccountMenuButton><ox-passwords-face size="1.75rem" [name]="account.name()" /></ng-template>
            <button type="button" oxAccountMenuItem icon="pi pi-cog" label="Settings" (click)="frame.show('settings')"></button>
            <button type="button" oxAccountMenuItem icon="pi pi-desktop" label="Devices" (click)="frame.show('settings', 'devices')"></button>
            <button type="button" oxAccountMenuItem icon="pi pi-lock" label="Lock" (click)="lock.lock()"></button>
            <button type="button" oxAccountMenuItem icon="pi pi-sign-out" label="Sign out" (click)="lock.lock('out')"></button>
          </ox-account-menu>
        </ox-app-bar>
        <!-- No main element: the shell is one already. -->
        <div #main class="page" tabindex="-1" [class.full]="place.page === 'vault' || place.page === 'settings'">
          @switch (place.page) {
            @case ('vault') { <ox-passwords-vault /> }
            @case ('make') { <ox-passwords-make /> }
            @case ('check') { <ox-passwords-check /> }
            @case ('share') { <ox-passwords-share /> }
            @case ('send') { <ox-passwords-send /> }
            @case ('help') { <ox-passwords-help /> }
            @case ('browser') { <ox-passwords-browser /> }
            @case ('settings') { <ox-passwords-settings /> }
          }
        </div>
      </ox-app-shell>
      <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="frame.read([$event.id])" (onMarkUnread)="frame.read([$event.id], false)" (onMarkAllRead)="frame.read()" /></div></p-popover>
      <ox-passwords-jump />
      <ox-passwords-edit />
      <ox-passwords-move />
      <ox-passwords-folder />
      <ox-passwords-fix />
      <ox-passwords-large />
      <ox-passwords-again />
    }
    <ox-snackbar [(message)]="frame.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-popover { display: contents; }
    .page { position: relative; container: ox-passwords / inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 1.25rem 1.5rem; overflow: auto; outline: none; }
    .page.full { padding: 0; overflow: hidden; }
    ox-passwords-door { height: 100%; overflow: auto; }
    .held { font-variant-numeric: tabular-nums; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    @media (max-width: 40rem) { .page { padding: 1rem; } .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class PasswordsPage {
  protected readonly account = inject(Account);
  private readonly acts = inject(Acts);
  private readonly checks = inject(Checks);
  protected readonly clip = inject(Clip);
  private readonly filters = inject(Filters);
  protected readonly frame = inject(Frame);
  private readonly helping = inject(Helping);
  protected readonly lock = inject(Lock);
  private readonly safe = inject(Safe);
  private readonly sending = inject(Sending);
  private readonly sharing = inject(Sharing);
  protected readonly pages = PAGES;
  protected readonly shortcuts = SHORTCUTS;
  protected readonly adds: MenuItem[] = KIND_IDS.filter((kind) => kind !== 'passkey').map((kind) => ({ label: KINDS[kind].name, icon: KINDS[kind].icon, command: () => this.add(kind) }));
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.frame.place().page) ?? PAGES[0]);
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.frame.notices().map(({ id, title, body, at, read, icon, place }) => ({ id, title, body, href: hrefOf(place), time: at, read, icon })));
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private readonly vault = viewChild(VaultPage);
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  constructor() {
    // A phone has room for the list or for one item, so it begins with the list.
    if (injectScreen().phone()) this.frame.close();
    // A form that was open is not there any more after unlocking.
    effect(() => {
      if (this.lock.door() !== 'open') for (const form of [this.sharing.form, this.sending.editing, this.sending.ready, this.helping.editing]) form.set(null);
    });
    // Another page starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { page, item, circle, send, part } = this.frame.place();
      const now = [page, item, circle, send, part].join('/');
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
  }

  protected badge(page: Page): string | null {
    const many = { check: this.checks.urgent(), share: this.sharing.waiting(), help: this.helping.asking().length }[page as 'check' | 'share' | 'help'];
    return many ? String(many) : null;
  }
  protected openNotice(id: string): void {
    this.frame.read([id]);
    const notice = this.frame.notices().find((own) => own.id === id);
    if (notice) this.frame.go(notice.place);
  }
  /** Something new belongs in the vault or folder you are looking at. */
  protected add(kind = this.filters.kind()): void {
    this.frame.editing.set({ kind, start: this.filters.here() });
  }
  private step(by: 1 | -1): void {
    const shown = this.filters.shown();
    const next = shown[shown.findIndex(({ id }) => id === this.frame.place().item) + by];
    if (next) this.frame.open(next.id);
  }

  protected keys(event: KeyboardEvent): void {
    if (this.lock.door() !== 'open') return;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      return this.frame.searching.set(true);
    }
    if (!isForPage(event)) return;
    const page = PAGES.find(({ key }) => key === event.key);
    if (Date.now() - this.going() < 1200 && page) this.frame.show(page.id);
    else if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === 'L') this.lock.lock();
    else if (event.key === 'n') this.add();
    else if (event.key === '/') this.main()?.nativeElement.querySelector<HTMLElement>('input[type=search]')?.focus();
    else if (!this.withItem(event.key)) return;
    if (event.key !== 'g') this.going.set(0);
    event.preventDefault();
  }
  /** What a key does with the item that is open. */
  private withItem(key: string): boolean {
    const item = this.frame.place().page === 'vault' ? this.safe.item(this.frame.place().item) : undefined;
    if (!item) return false;
    if (key === 'j' || key === 'k') this.step(key === 'j' ? 1 : -1);
    else if (key === 'Escape') this.frame.close();
    else if (item.removed) return false;
    else if (key === 'u') this.acts.copy(item, 'user');
    else if (key === 'p') this.acts.copy(item, item.kind === 'card' ? 'number' : 'password');
    else if (key === 'o') this.acts.copyCode(item);
    else if (key === 's') this.vault()?.view()?.toggle();
    else if (key === 'e') this.acts.edit(item);
    else if (key === 'f') this.safe.star([item.id], !item.favourite);
    else if (key === 'Delete') this.acts.remove([item.id]);
    else return false;
    return true;
  }
}
