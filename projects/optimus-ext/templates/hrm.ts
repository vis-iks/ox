import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { AddDialog } from './hrm/add-dialog';
import { CandidateView } from './hrm/candidate-view';
import { ChangeDialog } from './hrm/change-dialog';
import { VIEWERS } from './hrm/data';
import { Directory } from './hrm/directory';
import { Files } from './hrm/files';
import { GoodbyeDialog } from './hrm/goodbye-dialog';
import { Hiring } from './hrm/hiring';
import { HiringPage } from './hrm/hiring-page';
import { HomePage } from './hrm/home-page';
import { Hours } from './hrm/hours';
import { HoursPage } from './hrm/hours-page';
import { Inbox } from './hrm/inbox';
import { Journal } from './hrm/journal';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './hrm/jump';
import { LeaveDialog } from './hrm/leave-dialog';
import { LeavePage } from './hrm/leave-page';
import { Leaves } from './hrm/leaves';
import { MeetingDialog } from './hrm/meeting-dialog';
import type { Page } from './hrm/model';
import { Office } from './hrm/office';
import { Face, hrefOf } from './hrm/parts';
import { PeoplePage } from './hrm/people-page';
import { PersonView } from './hrm/person-view';
import { RefuseDialog } from './hrm/refuse-dialog';
import { ReportsPage } from './hrm/reports-page';
import { Reviews } from './hrm/reviews';
import { ReviewsPage } from './hrm/reviews-page';
import { SettingsPage } from './hrm/settings-page';
import { SignDialog } from './hrm/sign-dialog';
import { Staff } from './hrm/staff';
import { Tasks } from './hrm/tasks';

/**
 * Everybody who works for you, as Personio and BambooHR do it, with everything working: who they are and what
 * they can, who leads whom, where they work, leave, hours, hiring, reviews, talks between two, papers to sign and
 * reports. What you see depends on who you are: switch at the top right. This file only puts the pages together.
 * What they show and change is in the stores (`staff`, `leaves`, `hours`, `hiring`, `reviews`, `journal`, `files`
 * and `tasks`): put your API there, and `Office.place` in your router. `Staff.may` says who may see what; let
 * your server decide the same.
 */
@Component({
  selector: 'ox-hrm-page',
  imports: [AddDialog, Button, CandidateView, ChangeDialog, Face, GoodbyeDialog, HiringPage, HomePage, HoursPage, JumpPalette, LeaveDialog, LeavePage, MeetingDialog, OX_ACCOUNT_MENU_IMPORTS, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFocusBack, OxNotificationList, OxPagerStepper, OxShortcuts, OxSnackbar, PeoplePage, PersonView, Popover, RefuseDialog, ReportsPage, ReviewsPage, SettingsPage, SignDialog],
  providers: [Directory, Files, Hiring, Hours, Inbox, Journal, Leaves, Office, Reviews, Staff, Tasks],
  template: `
    @let place = office.place();
    <ox-app-shell content="bleed">
      <ox-nav-rail oxAppShellNav label="Zonnekade">
        <a oxNavRailBrand href="#/home" (click)="$event.preventDefault(); office.show('home')"><i class="pi pi-sun" aria-hidden="true"></i><span class="ox-nav-rail-hide">Zonnekade</span></a>
        @for (page of pages(); track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [badge]="badge(page.id)" [active]="place.page === page.id" (click)="$event.preventDefault(); office.show(page.id)"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>
          @if (inside()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" [ariaLabel]="'Back to ' + page().name" [title]="'Back to ' + page().name" (onClick)="office.back()" /> } @else { <i [class]="page().icon" aria-hidden="true"></i> }
          <h1>{{ page().name }}</h1>
        </div>
        <div oxAppBarActions>
          @if (inside()) { <ox-pager-stepper [label]="place.candidate ? 'candidate' : 'person'" [index]="at()" [total]="at() < 0 ? 0 : near().length" (onChange)="step($event)" /> }
          @else if (hr() && place.page === 'people') { <p-button size="small" icon="pi pi-plus" label="Add somebody" (onClick)="office.adding.set({})" /> }
          @else if (place.page === 'leave') { <p-button size="small" icon="pi pi-calendar-plus" label="Ask for leave" (onClick)="office.asking.set({ person: office.viewer() })" /> }
          @else if (place.page === 'hiring' && hiring.current()?.open) { <p-button size="small" icon="pi pi-plus" label="Add a candidate" (onClick)="hiring.adding.set(true)" /> }
        </div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="office.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="office.unread()" [attr.aria-label]="office.unread() ? 'Notifications, ' + office.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
        <ox-account-menu oxAppBarEnd [name]="staff.me().name" [detail]="staff.me().role" [label]="'You are ' + staff.me().name + '. Your page, or look as somebody else'">
          <ng-template oxAccountMenuButton><ox-hrm-face size="1.75rem" [id]="office.viewer()" /></ng-template>
          <button type="button" oxAccountMenuItem icon="pi pi-user" label="Your page" (click)="office.person(office.viewer())"></button>
          <div oxAccountMenuGroup>
            <p class="as">Look as somebody else</p>
            @for (own of viewers; track own.id) { @if (own.id !== office.viewer()) { <button type="button" oxAccountMenuItem icon="pi pi-eye" [label]="staff.person(own.id).name" [value]="own.short" (click)="office.become(own.id)"></button> } }
          </div>
        </ox-account-menu>
      </ox-app-bar>
      <div #main class="page" tabindex="-1" [class.full]="!inside() && full.includes(place.page)">
        @switch (place.page) {
          @case ('home') { <ox-hrm-home /> }
          @case ('people') { @if (place.person; as id) { <ox-hrm-person-view [id]="id" /> } @else { <ox-hrm-people /> } }
          @case ('leave') { <ox-hrm-leave /> }
          @case ('hours') { <ox-hrm-hours /> }
          @case ('reviews') { <ox-hrm-reviews /> }
          @case ('hiring') { @if (candidate(); as own) { <ox-hrm-candidate [candidate]="own" /> } @else { <ox-hrm-hiring /> } }
          @case ('reports') { <ox-hrm-reports /> }
          @case ('settings') { <ox-hrm-settings /> }
        }
      </div>
    </ox-app-shell>
    <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="office.read([$event.id])" (onMarkUnread)="office.read([$event.id], false)" (onMarkAllRead)="office.read()" /></div></p-popover>
    <ox-hrm-jump />
    <ox-hrm-leave-dialog />
    @if (hr()) { <ox-hrm-add-dialog /><ox-hrm-change-dialog /><ox-hrm-goodbye-dialog /> }
    <ox-hrm-sign />
    <ox-hrm-meeting-dialog />
    <ox-hrm-refuse-dialog />
    <ox-snackbar [(message)]="office.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-popover { display: contents; }
    .page { position: relative; container-type: inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 1.25rem 1.5rem; overflow: auto; outline: none; }
    .page.full { overflow: hidden; }
    .as { margin: 0; padding: 0.375rem 0.75rem 0.125rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    @media (max-width: 40rem) { .page { padding: 1rem; } .page.full { overflow: auto; } .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class HrmPage {
  protected readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  private readonly directory = inject(Directory);
  protected readonly hiring = inject(Hiring);
  private readonly inbox = inject(Inbox);
  private readonly leaves = inject(Leaves);
  protected readonly screen = injectScreen();
  protected readonly shortcuts = SHORTCUTS;
  protected readonly viewers = VIEWERS;
  /** These fill the page and scroll inside. */
  protected readonly full: readonly Page[] = ['people', 'leave', 'hiring'];
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly pages = computed(() => PAGES.filter((own) => !own.for || own.for.includes(this.office.access())));
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.office.place().page) ?? PAGES[0]);
  /** Somebody is open, or a candidate. */
  protected readonly inside = computed(() => !!(this.office.place().person && this.office.place().page === 'people') || !!this.office.place().candidate);
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.office.news().map(({ id, title, body, at, read, icon, place }) => ({ id, title, body, href: hrefOf(place), time: at, read, icon })));
  protected readonly candidate = computed(() => this.hiring.candidate(this.office.place().candidate));
  /** Those of this page, to go through them one by one. */
  protected readonly near = computed(() => (this.office.place().candidate ? this.hiring.of(this.hiring.candidate(this.office.place().candidate)?.job ?? '') : this.directory.shown()).map(({ id }) => id));
  protected readonly at = computed(() => this.near().indexOf(this.office.place().candidate ?? this.office.place().person ?? ''));
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  /** What the maps are drawn on: a style address, or `null` for a plain ground. */
  readonly basemap = this.office.basemap;

  constructor() {
    // Another page or person starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { page, person, candidate } = this.office.place();
      const now = [page, person, candidate].join('/');
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
  }

  protected badge(page: Page): string | null {
    const many = page === 'home' ? this.inbox.total() : page === 'leave' ? this.leaves.all().filter((own) => this.leaves.mayDecide(own)).length : 0;
    return many ? String(many) : null;
  }
  protected openNotice(id: string): void {
    this.office.read([id]);
    const notice = this.office.news().find((own) => own.id === id);
    if (notice) this.office.place.set(notice.place);
  }
  protected step(at: number): void {
    const next = this.near()[at];
    if (!next) return;
    if (this.office.place().candidate) this.office.candidate(next);
    else this.office.person(next, this.office.place().tab);
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.office.searching.set(true);
    }
    if (!isForPage(event)) return;
    const page = this.pages().find((own) => own.key === event.key);
    if (Date.now() - this.going() < 1200 && page) this.office.show(page.id);
    else if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === 'a') this.office.asking.set({ person: this.office.viewer() });
    else if (event.key === '/' && !this.inside()) this.main()?.nativeElement.querySelector<HTMLElement>('input[type=search]')?.focus();
    else if (this.inside() && (event.key === 'j' || event.key === 'k')) this.step(this.at() + (event.key === 'j' ? 1 : -1));
    else if (this.inside() && event.key === 'Escape') this.office.back();
    else return;
    if (event.key !== 'g') this.going.set(0);
    event.preventDefault();
  }
}
