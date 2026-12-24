import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Booking } from './booking';
import type { Ride } from './data';
import { LOOK } from './look';
import { euro } from './money';
import { RideDetail } from './ride-detail';
import { Rides } from './rides';
import { RoutePicture } from './route-picture';

/** What is planned and what you did before, with a page for each ride. */
@Component({
  selector: 'ox-ride-activity',
  imports: [Button, DatePipe, FormsModule, OxEmptyState, RideDetail, RoutePicture, Select],
  template: `
    @if (open(); as ride) {
      <ox-ride-detail [ride]="ride" />
    } @else {
      @if (rides.planned().length) {
        <h3>Planned</h3>
        @for (ride of rides.planned(); track ride.id) {
          <article>
            <ox-ride-route [path]="ride.way.path" />
            <div class="line between"><span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="ride.id" (click)="rides.openId.set(ride.id)">{{ ride.at | date: 'EEEE d MMMM, HH:mm' }}</button><span class="muted">{{ ride.stops[0].name }} to {{ ride.stops.at(-1)?.name }}</span></span><span class="number">{{ euro(ride.price.total) }}</span></div>
          </article>
        }
      }
      <div class="line between">
        <h3>Before</h3>
        <p-select size="small" ariaLabel="Which rides" [options]="kinds" optionLabel="label" optionValue="value" [ngModel]="kind()" (ngModelChange)="kind.set($event)" />
      </div>
      <ul class="rows">
        @for (ride of shown(); track ride.id) {
          <li class="row">
            <ox-ride-route class="small" [width]="128" [path]="ride.way.path" />
            <span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="ride.id" (click)="rides.openId.set(ride.id)">{{ ride.stops.at(-1)?.name }}</button><span class="muted">{{ ride.at | date: 'd MMM, HH:mm' }}</span><span class="muted">{{ ride.state === 'cancelled' ? 'Cancelled' : ride.service === 'package' ? 'Package' : '' }}{{ ride.state === 'done' && ride.service !== 'package' ? euro(ride.price.total + ride.tip) : ride.state === 'done' ? ', ' + euro(ride.price.total + ride.tip) : ride.price.total ? ', ' + euro(ride.price.total) : '' }}</span></span>
            @if (ride.state === 'done') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-replay" [ariaLabel]="'Book the ride to ' + ride.stops.at(-1)?.name + ' again'" (onClick)="booking.repeat(ride)" /> }
          </li>
        }
      </ul>
      @if (!shown().length) { <ox-empty-state icon="pi pi-car" title="Nothing here yet" text="Rides of this kind show up when you took one." actionLabel="Order a ride" actionIcon="pi pi-car" (onAction)="booking.panel.set('ride')" /> }
      @if (kind() === 'all' && rides.past().length > most()) { <p-button class="wide" size="small" severity="secondary" [text]="true" label="Show more" (onClick)="most.set(most() + 10)" /> }
    }
  `,
  styles: [LOOK, `
    article { position: relative; display: grid; gap: 0.75rem; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    article:hover { background: var(--p-content-hover-background); }
    article ox-ride-route { height: 7rem; }
    .small { flex: none; width: 4.5rem; height: 4.5rem; }
    h3 { margin: 0; }
  `],
})
export class Activity {
  protected readonly booking = inject(Booking);
  protected readonly rides = inject(Rides);
  protected readonly euro = euro;
  protected readonly kinds = [{ value: 'all', label: 'All' }, { value: 'ride', label: 'Rides' }, { value: 'package', label: 'Packages' }, { value: 'cancelled', label: 'Cancelled' }];
  protected readonly kind = signal('all');
  protected readonly most = signal(8);
  protected readonly open = computed(() => this.rides.all().find((ride) => ride.id === this.rides.openId()) ?? null);
  protected readonly shown = computed(() => {
    const kind = this.kind();
    const fits = (ride: Ride): boolean => kind === 'all' || (kind === 'cancelled' ? ride.state === 'cancelled' : ride.state === 'done' && (ride.service === 'package') === (kind === 'package'));
    return this.rides.past().filter(fits).slice(0, this.most());
  });
}
