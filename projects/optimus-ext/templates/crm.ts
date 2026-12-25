import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { SplitButton } from '@openng/optimus-ui/splitbutton';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { Book, kindOf } from './crm/book';
import { CloseDialog } from './crm/close-dialog';
import { CompaniesPage } from './crm/companies-page';
import { CreateDialog } from './crm/create-dialog';
import { DealsPage } from './crm/deals-page';
import { Desk } from './crm/desk';
import { Filters } from './crm/filters';
import { ImportDialog } from './crm/import-dialog';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './crm/jump';
import { Log } from './crm/log';
import { ME, type RecordKind, type Ref } from './crm/model';
import { RECORDS } from './crm/names';
import { NextDialog } from './crm/next-dialog';
import { Options } from './crm/options';
import { PeoplePage } from './crm/people-page';
import { Planner } from './crm/planner';
import { RecordView } from './crm/record-view';
import { ReportsPage } from './crm/reports-page';
import { Selection } from './crm/selection';
import { SettingsPage } from './crm/settings-page';
import { TodoPage } from './crm/todo-page';
import { today } from './crm/words';

/** The page that shows the records of a kind. */
const KINDS: Partial<Record<string, RecordKind>> = { deals: 'deal', people: 'person', companies: 'company' };

/**
 * Who you sell to, as Pipedrive and Attio do it, with everything working: deals on a board, in a forecast
 * and in a table, people and companies with all that was said, mails from templates, calls, a next step for
 * every deal, reports, and people from a file. This file only puts the pages together. What they show and
 * change is in the stores (`desk`, `book`, `log` and `filters`): put your API there, and `Desk.place` in your router.
 */
@Component({
  selector: 'ox-crm-page',
  imports: [Button, CloseDialog, CompaniesPage, CreateDialog, DealsPage, ImportDialog, JumpPalette, NextDialog, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFocusBack, OxNotificationList, OxPagerStepper, OxShortcuts, OxSnackbar, PeoplePage, Popover, RecordView, ReportsPage, SettingsPage, SplitButton, TodoPage],
  providers: [Book, Desk, Filters, Log, Options, Planner, Selection],
  template: `
    @let place = desk.place();
    <ox-app-shell content="bleed">
      <ox-nav-rail oxAppShellNav label="Harbour sales">
        <a oxNavRailBrand href="#/deals" (click)="$event.preventDefault(); desk.show('deals')"><i class="pi pi-compass" aria-hidden="true"></i><span class="ox-nav-rail-hide">Harbour sales</span></a>
        @for (page of pages; track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [badge]="page.id === 'todo' && due() ? '' + due() : null" [active]="place.page === page.id" (click)="$event.preventDefault(); desk.show(page.id)"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>
          @if (place.record) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" [ariaLabel]="'Back to ' + page().name" [title]="'Back to ' + page().name" (onClick)="desk.close()" /> } @else { <i [class]="page().icon" aria-hidden="true"></i> }
          <h1>{{ page().name }}</h1>
        </div>
        <div oxAppBarActions>
          @if (place.record) { <ox-pager-stepper [label]="kindName()" [index]="at()" [total]="at() < 0 ? 0 : near().length" (onChange)="desk.open(near()[$event])" /> }
          @if (!place.record || !screen.phone()) { <p-splitbutton size="small" icon="pi pi-plus" [label]="'New ' + names[newKind()].name.toLowerCase()" expandAriaLabel="Something else that is new" appendTo="body" [model]="$any(others())" (onClick)="create()" /> }
        </div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="desk.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="desk.unread()" [attr.aria-label]="desk.unread() ? 'Notifications, ' + desk.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
      </ox-app-bar>
      <div #main class="page" tabindex="-1" [class.full]="!place.record && full.includes(place.page)">
        @if (place.record; as ref) { @for (own of [ref]; track own) { <ox-crm-record [ref]="own" /> } }
        @else {
          @switch (place.page) {
            @case ('deals') { <ox-crm-deals /> }
            @case ('todo') { <ox-crm-todos /> }
            @case ('people') { <ox-crm-people /> }
            @case ('companies') { <ox-crm-companies /> }
            @case ('reports') { <ox-crm-reports /> }
            @case ('settings') { <ox-crm-settings /> }
          }
        }
      </div>
    </ox-app-shell>
    <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="desk.read([$event.id])" (onMarkUnread)="desk.read([$event.id], false)" (onMarkAllRead)="desk.read()" /></div></p-popover>
    <ox-crm-create />
    <ox-crm-close />
    <ox-crm-next-step />
    <ox-crm-import />
    <ox-crm-jump />
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-popover { display: contents; }
    .page { position: relative; container-type: inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 1.25rem 1.5rem; overflow: auto; outline: none; }
    .page.full { overflow: hidden; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    @media (max-width: 40rem) { .page { padding: 1rem; } .page.full { overflow: auto; } .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class CrmPage {
  protected readonly desk = inject(Desk);
  private readonly filters = inject(Filters);
  private readonly log = inject(Log);
  private readonly planner = inject(Planner);
  private readonly selection = inject(Selection);
  protected readonly screen = injectScreen();
  protected readonly pages = PAGES;
  protected readonly shortcuts = SHORTCUTS;
  protected readonly names = RECORDS;
  /** These fill the page and scroll inside. */
  protected readonly full = ['deals', 'people', 'companies'];
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.desk.place().page) ?? PAGES[0]);
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.desk.notices().map(({ id, title, body, at, read, icon, record }) => ({ id, title, body, href: `#/${record}`, time: at, read, icon })));
  /** What you have to do today or should have done. */
  protected readonly due = computed(() => this.log.planned().filter(({ owner, due }) => owner === ME && due!.slice(0, 10) <= today()).length);
  protected readonly newKind = computed<RecordKind>(() => KINDS[this.desk.place().page] ?? 'deal');
  protected readonly others = computed(() => (['deal', 'person', 'company'] as const).filter((kind) => kind !== this.newKind()).map((kind) => ({ label: `New ${RECORDS[kind].name.toLowerCase()}`, icon: RECORDS[kind].icon, command: () => this.desk.creating.set({ kind }) })));
  protected readonly kindName = computed(() => RECORDS[kindOf(this.desk.place().record!)].name.toLowerCase());
  /** The records of this page, to go through them one by one. */
  protected readonly near = computed<readonly Ref[]>(() => {
    switch (this.desk.place().page) {
      case 'deals': return this.filters.deals.shown().map(({ id }) => `deal/${id}` as const);
      case 'people': return this.filters.people.shown().map(({ id }) => `person/${id}` as const);
      case 'companies': return this.filters.companies.shown().map(({ id }) => `company/${id}` as const);
      default: return [...new Set(this.planner.groups(null).flatMap(({ items }) => items).flatMap(({ about }) => about.slice(0, 1)))];
    }
  });
  protected readonly at = computed(() => this.near().indexOf(this.desk.place().record!));
  private readonly view = viewChild(RecordView);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  constructor() {
    // Another page or record starts at its top, without what was ticked before, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { page, record } = this.desk.place();
      const now = `${page}/${record ?? ''}`;
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        this.selection.refs.set([]);
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
  }

  protected create(): void {
    this.desk.creating.set({ kind: this.newKind() });
  }
  protected openNotice(id: string): void {
    this.desk.read([id]);
    const notice = this.desk.notices().find((own) => own.id === id);
    if (notice) this.desk.open(notice.record);
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.desk.searching.set(true);
    }
    if (!isForPage(event)) return;
    const { record } = this.desk.place();
    const page = PAGES.find((own) => own.key === event.key);
    const ways = { n: 'note', e: 'mail', l: 'call', t: 'plan' } as const;
    if (Date.now() - this.going() < 1200 && page) this.desk.show(page.id);
    else if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === 'c') this.create();
    else if (event.key === '/' && !record) document.querySelector<HTMLElement>('ox-crm-filter-bar input')?.focus();
    else if (record && (event.key === 'j' || event.key === 'k')) this.step(event.key === 'j' ? 1 : -1);
    else if (record && event.key in ways) this.view()?.start(ways[event.key as keyof typeof ways]);
    else if (record && event.key === 'Escape') this.desk.close();
    else return;
    if (event.key !== 'g') this.going.set(0);
    event.preventDefault();
  }
  private step(by: number): void {
    const next = this.near()[this.at() + by];
    if (next) this.desk.open(next);
  }
}
