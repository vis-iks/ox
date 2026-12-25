import { Component, ElementRef, afterRenderEffect, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Popover } from '@openng/optimus-ui/popover';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { Atlas } from './trips/atlas';
import { BookingDialog } from './trips/booking-dialog';
import { Bookings } from './trips/bookings';
import { BookingsPage } from './trips/bookings-page';
import { CopyDialog } from './trips/copy-dialog';
import { CostDialog } from './trips/cost-dialog';
import { Costs } from './trips/costs';
import { CostsPage } from './trips/costs-page';
import { VIEWERS } from './trips/data-people';
import { Desk } from './trips/desk';
import { GuidesPage } from './trips/guides-page';
import { HomePage } from './trips/home-page';
import { Journal } from './trips/journal';
import { JournalPage } from './trips/journal-page';
import { JumpPalette, SHORTCUTS, TABS, isForPage } from './trips/jump';
import { ListsPage } from './trips/lists-page';
import type { TripPage, Whereabouts } from './trips/model';
import { PaperPage } from './trips/paper-page';
import { Face, Faces, PlaceLink, hrefOf } from './trips/parts';
import { PayDialog } from './trips/pay-dialog';
import { PlaceDialog } from './trips/place-dialog';
import { Plan } from './trips/plan';
import { PlanPage } from './trips/plan-page';
import { ShareDialog } from './trips/share-dialog';
import { Talk } from './trips/talk';
import { Things } from './trips/things';
import { TodayPage } from './trips/today-page';
import { TripDialog } from './trips/trip-dialog';
import { TripSettings } from './trips/trip-settings';
import { Trips } from './trips/trips';
import { Whole } from './trips/whole';
import { isDay } from './trips/words';

/**
 * Trips with others, as Wanderlog does it, with everything working: the plan by day beside its map, with the way
 * between two stops and warnings about what will not work; bookings, costs and who owes whom, lists by person,
 * a page for the day you are on, the journal of a trip that is over, and guides to take ideas from. This file only
 * puts the pages together. What they show and change is in the stores (`trips`, `plan`, `bookings`, `costs`,
 * `things`, `talk`, `journal` and `atlas`): put your API there, and `Desk.place` in your router. `Trips.may` says
 * who may do what; let your server decide the same.
 */
@Component({
  selector: 'ox-trips-page',
  imports: [BookingDialog, BookingsPage, Button, CopyDialog, CostDialog, CostsPage, Face, Faces, GuidesPage, HomePage, JournalPage, JumpPalette, ListsPage, Menu, OX_ACCOUNT_MENU_IMPORTS, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFocusBack, OxNotificationList, OxShortcuts, OxSnackbar, PaperPage, PayDialog, PlaceDialog, PlaceLink, PlanPage, Popover, ShareDialog, TodayPage, TripDialog, TripSettings],
  providers: [Atlas, Bookings, Costs, Desk, Journal, Plan, Talk, Things, Trips, Whole],
  template: `
    @let place = desk.place();
    @let trip = trips.current();
    <ox-app-shell content="bleed" [(collapsed)]="collapsed">
      <ox-nav-rail oxAppShellNav label="Omweg">
        <a oxNavRailBrand [oxPlace]="{ page: 'home' }"><i class="pi pi-directions" aria-hidden="true"></i><span class="ox-nav-rail-hide">Omweg</span></a>
        <a oxNavItem icon="pi pi-home" label="Your trips" [active]="place.page === 'home'" [oxPlace]="{ page: 'home' }"></a>
        <a oxNavItem icon="pi pi-compass" label="Guides" [active]="place.page === 'guides'" [oxPlace]="{ page: 'guides' }"></a>
        @for (own of near(); track own.id) { <a oxNavItem [icon]="own.icon" [label]="own.name" [active]="trip?.id === own.id" [oxPlace]="own.place"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>@if (!trip) { <i [class]="place.page === 'guides' ? 'pi pi-compass' : 'pi pi-home'" aria-hidden="true"></i> }<h1>{{ trip ? trip.name : place.page === 'guides' ? 'Guides' : 'Your trips' }}</h1></div>
        @if (trip) { <nav oxAppBarTabs [attr.aria-label]="'Pages of ' + trip.name">@for (own of tabs(); track own.id) { <a [oxPlace]="{ page: 'trip', trip: trip.id, tab: own.id }" [attr.aria-current]="desk.tab() === own.id ? 'page' : null">{{ own.name }}</a> }</nav> }
        <div oxAppBarActions>
          @if (trip) {
            @if (here().length && !screen.phone()) { <ox-trips-faces class="here" [ids]="here()" [attr.title]="'Here now'" /> }
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-share-alt" label="Share" (onClick)="desk.sharing.set(trip.id)" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" ariaLabel="More for this trip" title="More" (onClick)="more.toggle($event)" />
          } @else { <p-button size="small" icon="pi pi-plus" label="New trip" (onClick)="desk.trip.set({})" /> }
        </div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="desk.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="desk.unread()" [attr.aria-label]="desk.unread() ? 'Notifications, ' + desk.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
        <ox-account-menu oxAppBarEnd [name]="desk.me().name" [detail]="desk.me().email" [label]="'You are ' + desk.me().name + '. Look as somebody else'">
          <ng-template oxAccountMenuButton><ox-trips-face size="1.75rem" [id]="desk.viewer()" /></ng-template>
          <div oxAccountMenuGroup>
            <p class="as">Look as somebody else</p>
            @for (own of viewers; track own.id) { @if (own.id !== desk.viewer()) { <button type="button" oxAccountMenuItem icon="pi pi-eye" [label]="desk.person(own.id).name" [value]="own.short" (click)="desk.become(own.id)"></button> } }
          </div>
        </ox-account-menu>
      </ox-app-bar>
      <div #main class="page" tabindex="-1" [class.full]="full()">
        @if (trip) {
          @switch (desk.tab()) {
            @case ('plan') { <ox-trips-plan-page [trip]="trip" /> }
            @case ('bookings') { <ox-trips-bookings-page [trip]="trip" /> }
            @case ('costs') { <ox-trips-costs-page [trip]="trip" /> }
            @case ('lists') { <ox-trips-lists-page [trip]="trip" /> }
            @case ('today') { <ox-trips-today-page [trip]="trip" /> }
            @case ('journal') { <ox-trips-journal-page [trip]="trip" /> }
            @case ('paper') { <ox-trips-paper [trip]="trip" /> }
          }
        } @else if (place.page === 'guides') { <ox-trips-guides /> }
        @else { <ox-trips-home /> }
      </div>
    </ox-app-shell>
    <p-menu #more appendTo="body" [popup]="true" [model]="actions()" />
    <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="desk.read([$event.id])" (onMarkUnread)="desk.read([$event.id], false)" (onMarkAllRead)="desk.read()" /></div></p-popover>
    <ox-trips-jump />
    @if (trips.mayEdit()) { <ox-trips-booking-dialog /><ox-trips-cost-dialog /><ox-trips-pay-dialog /><ox-trips-place-dialog /> }
    <ox-trips-trip-dialog />
    <ox-trips-settings />
    <ox-trips-share-dialog />
    <ox-trips-copy-dialog />
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    :is(p-popover, p-menu) { display: contents; }
    .page { position: relative; box-sizing: border-box; height: 100%; min-width: 0; overflow: auto; outline: none; }
    .page.full { overflow: hidden; }
    .here { --ox-avatar-stack-ground: var(--p-content-background); }
    .as { margin: 0; padding: 0.375rem 0.75rem 0.125rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    /* Above the button that turns from the plan to the map. */
    @media (max-width: 40rem) { ox-snackbar { inset-block-end: 4.5rem; } }
    @media (max-width: 40rem) { .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class TripsPage {
  private readonly atlas = inject(Atlas);
  protected readonly desk = inject(Desk);
  protected readonly trips = inject(Trips);
  protected readonly screen = injectScreen();
  protected readonly shortcuts = SHORTCUTS;
  protected readonly viewers = VIEWERS;
  /** The plan and the map need the room, so the menu starts as icons. */
  protected readonly collapsed = signal(true);
  /** These fill the page and scroll inside. */
  protected readonly full = computed(() => { const { page, guide } = this.desk.place(); return this.trips.current() ? ['plan', 'journal'].includes(this.desk.tab()) : page === 'guides' && !!guide; });
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  /** Straight to the trips that are near: the one under way and those that come. */
  protected readonly near = computed(() => [...this.trips.in('now'), ...this.trips.in('coming')].map((own): { id: string; name: string; icon: string; place: Whereabouts } => ({ id: own.id, name: own.name, icon: this.trips.phase(own) === 'now' ? 'pi pi-map-marker' : 'pi pi-calendar', place: { page: 'trip', trip: own.id, tab: this.trips.phase(own) === 'now' ? 'today' : 'plan' } })));
  protected readonly tabs = computed(() => { const trip = this.trips.current(); return trip ? TABS.filter((own) => !own.for || own.for.includes(this.trips.phase(trip))) : []; });
  protected readonly here = computed(() => (this.trips.looking()[this.trips.current()?.id ?? ''] ?? []).map(({ person }) => person).filter((id) => id !== this.desk.viewer()));
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.desk.news().map(({ id, title, body, at, read, icon, place }) => ({ id, title, body, href: hrefOf(place), time: at, read, icon })));
  protected readonly actions = computed<MenuItem[]>(() => {
    const trip = this.trips.current();
    if (!trip) return [];
    const owns = this.trips.owns();
    return [
      ...(owns ? [{ label: 'Change the trip', icon: 'pi pi-pencil', command: () => this.desk.trip.set({ id: trip.id }) }] : []),
      { label: 'Copy the trip', icon: 'pi pi-copy', command: () => this.desk.copying.set(trip.id) },
      { label: 'Print', icon: 'pi pi-print', command: () => this.desk.open(trip.id, 'paper') },
      { separator: true },
      owns ? { label: 'Remove the trip', icon: 'pi pi-trash', command: () => this.whole.remove(trip) } : { label: 'Leave the trip', icon: 'pi pi-sign-out', command: () => { this.trips.leave(trip, this.desk.viewer()); this.desk.home(); } },
    ];
  });
  private readonly whole = inject(Whole);

  /** What the maps are drawn on: a style address, or `null` for a plain ground. */
  readonly basemap = this.desk.basemap;

  constructor() {
    // Another trip or person begins with the whole trip and no card open.
    effect(() => {
      this.trips.current()?.id;
      this.desk.viewer();
      untracked(() => {
        this.atlas.focus.set(null);
        this.atlas.selected.set(null);
        this.atlas.hovered.set(null);
      });
    });
    // Another page starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const now = hrefOf(this.desk.place());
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
    if (notice) this.desk.place.set(notice.place);
  }

  /** The day before or after the one on the map. */
  private turn(step: number): void {
    const [days, focus] = [this.trips.days(), this.atlas.focus()];
    const at = focus && isDay(focus) ? days.indexOf(focus) + step : step > 0 ? 0 : days.length - 1;
    if (days[at]) this.atlas.focus.set(days[at]);
  }
  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.desk.searching.set(true);
    }
    if (!isForPage(event)) return;
    const trip = this.trips.current();
    const plan = !!trip && this.desk.tab() === 'plan';
    const tab = this.tabs().find((own) => own.key === event.key)?.id as TripPage | undefined;
    if (Date.now() - this.going() < 1200 && (tab || event.key === 'h' || event.key === 'g')) {
      if (event.key === 'h') this.desk.home();
      else if (event.key === 'g') this.desk.place.set({ page: 'guides' });
      else this.desk.open(trip!.id, tab);
      this.going.set(0);
      return event.preventDefault();
    }
    if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === 'n') this.desk.trip.set({});
    else if (plan && event.key === '/') this.main()?.nativeElement.querySelector<HTMLElement>('ox-trips-place-field input')?.focus();
    else if (plan && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !(event.target as Element).closest?.('[role=tablist], [role=radiogroup]')) this.turn(event.key === 'ArrowRight' ? 1 : -1);
    else if (plan && event.key === 'Escape' && (this.atlas.selected() || this.atlas.focus())) (this.atlas.selected() ? this.atlas.selected : this.atlas.focus).set(null);
    else return;
    event.preventDefault();
  }
}
