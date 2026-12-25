import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxBookingCard } from 'optimus-ext/booking-card';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Atlas } from './atlas';
import { bookingWords } from './booking-kinds';
import { Bookings } from './bookings';
import { Costs } from './costs';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Booking, Trip } from './model';
import { money } from './money';
import { NightsBar } from './nights-bar';
import { Plan } from './plan';
import { Trips } from './trips';
import { count, dayName } from './words';

type Group = 'all' | 'travel' | 'stay' | 'out' | 'open';

/** What is booked, on its days: flights, trains, beds, a car, tables and tickets, each with its times, codes and files. */
@Component({
  selector: 'ox-trips-bookings-page',
  imports: [Button, FormsModule, NightsBar, OxBookingCard, OxEmptyState, SelectButton],
  template: `
    <div class="page">
      <div class="line wrap">
        <h2 class="grow">{{ head() }}</h2>
        @if (all().length) { <p-selectbutton size="small" ariaLabel="Which bookings" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(groups())" [ngModel]="group()" (ngModelChange)="group.set($event)" /> }
        @if (trips.mayEdit()) { <p-button size="small" icon="pi pi-plus" label="Add a booking" (onClick)="desk.booking.set({})" /> }
      </div>
      @if (trip().from && (all().length || trips.mayEdit())) { <section class="box"><header><h3>Where you sleep</h3></header><ox-trips-nights class="nights" [trip]="trip()" /></section> }
      <div class="days">@for (day of days(); track day.day) {
        <section [attr.aria-label]="day.name">
          <h3 class="line"><span class="dot" [style.background]="day.color"></span>{{ day.name }}<span class="muted note">{{ day.note }}</span></h3>
          <div class="cards">
            @for (own of day.bookings; track own.booking.id) {
              <ox-booking-card locale="en-GB" [booking]="own.card" [openable]="trips.mayEdit()" (onOpen)="desk.booking.set({ id: own.booking.id })" (onCopy)="desk.say('The code is copied')">
                <span oxBookingCardActions class="line">
                  @if (trips.mayEdit() && (own.booking.state === 'held' || own.booking.state === 'waiting')) { <p-button size="small" label="Confirm" (onClick)="bookings.confirm(own.booking)" /> }
                  <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-map" [ariaLabel]="'Show ' + own.booking.title + ' in the plan'" title="Show in the plan" (onClick)="show(own.booking)" />
                </span>
                @if (own.booking.note) { <p class="own small">{{ own.booking.note }}</p> }
              </ox-booking-card>
            }
          </div>
        </section>
      }</div>
      @if (!days().length) {
        <ox-empty-state icon="pi pi-ticket" [title]="all().length ? 'Nothing of this kind' : 'Nothing booked yet'" [text]="all().length ? 'Choose another kind above.' : 'Put your flights, beds and tables here. They go to the right days of the plan by themselves.'" [actionLabel]="trips.mayEdit() && !all().length ? 'Add a booking' : ''" (onAction)="desk.booking.set({})" />
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .box { gap: 0; }
    .nights { padding: 0.75rem 1rem 1rem; }
    .days { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(26rem, 100%), 1fr)); align-items: start; gap: 1.5rem 1rem; }
    .cards { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .note { font-weight: 400; }
    .own { padding: 0 1rem 1rem; color: var(--p-text-muted-color); }
  `],
})
export class BookingsPage {
  private readonly atlas = inject(Atlas);
  protected readonly bookings = inject(Bookings);
  private readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  protected readonly group = signal<Group>('all');
  protected readonly all = this.bookings.current;
  protected readonly head = computed(() => (this.all().length ? count(this.all().length, 'booking') : 'Bookings'));
  protected readonly groups = computed(() => [{ id: 'all', name: 'All' }, { id: 'travel', name: 'Travel' }, { id: 'stay', name: 'Beds' }, { id: 'out', name: 'Tables and tickets' }, ...(this.bookings.open().length ? [{ id: 'open', name: `To confirm (${this.bookings.open().length})` }] : [])]);

  protected readonly days = computed(() => {
    const [group, trip] = [this.group(), this.trip()];
    const shown = this.all().filter(({ kind, state }) => group === 'all' || (group === 'open' ? state === 'held' || state === 'waiting' : group === 'out' ? !bookingWords(kind).to : group === 'stay' ? kind === 'hotel' : !!bookingWords(kind).to && kind !== 'hotel'));
    return [...new Set(shown.map(({ from }) => from.at.slice(0, 10)))].map((day) => ({
      day, name: dayName(day), note: trip.names[day] ?? '', color: this.trips.color(trip, day),
      bookings: shown.filter(({ from }) => from.at.startsWith(day)).map((booking) => ({ booking, card: this.bookings.card(booking, this.priceOf(booking)) })),
    }));
  });
  private priceOf(booking: Booking): string | undefined {
    const costs = this.costs.forBooking(booking.id);
    return costs.length ? costs.map(({ amount, currency }) => money(amount, currency)).join(' + ') : undefined;
  }

  protected show(booking: Booking): void {
    const stop = this.plan.of(booking.trip).find((own) => own.booking === booking.id);
    this.desk.open(booking.trip);
    this.atlas.focus.set(stop?.where ?? null);
    this.atlas.selected.set(stop?.id ?? null);
  }
}
