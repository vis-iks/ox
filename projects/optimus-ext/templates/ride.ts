import { Component, computed, effect, inject, viewChild } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { OxMapShell, type ShellRailItem } from 'optimus-ext/map-shell';
import { Account } from './ride/account';
import { AccountPanel } from './ride/account-panel';
import { Activity } from './ride/activity';
import { Booking } from './ride/booking';
import { RideDone } from './ride/done';
import { RideHome } from './ride/home';
import { LiveRide } from './ride/live';
import { RideMap } from './ride/map-view';
import { NoticeArea, Notices } from './ride/notice';
import { RideOptions } from './ride/options';
import { Payment } from './ride/payment';
import { Rides } from './ride/rides';
import { RideWhere } from './ride/where';

/**
 * Ordering a ride, as with Uber: where to and which car, a driver to follow and write with, then the receipt,
 * stars and a tip. Reserving, packages and a car by the hour go the same way. `Booking`, `Rides` and
 * `Account` in `ride/` hold everything in memory: put your prices, your drivers and your account there.
 */
@Component({
  selector: 'ox-ride-page',
  imports: [AccountPanel, Activity, LiveRide, NoticeArea, OxMapShell, Payment, RideDone, RideHome, RideMap, RideOptions, RideWhere],
  providers: [Account, Booking, MessageService, Notices, Rides],
  template: `
    <ox-map-shell railLabels [items]="items()" [(panel)]="booking.panel" [sidebarTitle]="title()" [sidebarView]="view()">
      <div oxShellSidebar class="panel">
        @switch (booking.panel()) {
          @case ('ride') {
            @if (rides.live()) {
              @if (rides.phase() === 'done') { <ox-ride-done /> } @else { <ox-ride-live /> }
            } @else {
              @switch (booking.step()) {
                @case ('where') { <ox-ride-where /> }
                @case ('options') { <ox-ride-options /> }
                @default { <ox-ride-home /> }
              }
            }
          }
          @case ('activity') { <ox-ride-activity /> }
          @case ('account') { <ox-ride-account /> }
        }
      </div>
      <ox-ride-map [basemap]="basemap" />
    </ox-map-shell>
    <ox-ride-payment />
    <ox-ride-notices />
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-map-shell { flex: 1; min-height: 0; }
    .panel { display: flex; flex: 1 0 auto; flex-direction: column; }
    .panel > * { flex: 1 0 auto; }
  `,
})
export class RidePage {
  readonly basemap: string | null = 'https://tiles.openfreemap.org/styles/liberty';
  readonly booking = inject(Booking);
  readonly rides = inject(Rides);
  readonly items = computed<readonly ShellRailItem[]>(() => [
    { id: 'ride', label: 'Ride', icon: 'pi pi-car', badge: this.rides.live() && this.booking.panel() !== 'ride' ? 1 : undefined },
    { id: 'activity', label: 'Activity', icon: 'pi pi-history' },
    { id: 'account', label: 'Account', icon: 'pi pi-user' },
  ]);
  readonly title = computed(() => this.items().find((item) => item.id === this.booking.panel())?.label ?? '');
  /** What the panel shows; a new view starts at its top. */
  readonly view = computed(() => (this.booking.panel() === 'activity' ? this.rides.openId() : this.booking.panel() === 'ride' ? (this.rides.live() ? (this.rides.phase() === 'done' ? 'done' : 'live') : this.booking.step() === 'home' ? null : this.booking.step()) : null));
  private readonly shell = viewChild.required(OxMapShell);

  constructor() {
    effect(() => this.booking.shell.set(this.shell()));
  }
}
