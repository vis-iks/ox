import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { FormsModule } from '@angular/forms';
import { OxBookingCard } from 'optimus-ext/booking-card';
import { Atlas } from './atlas';
import { Bookings } from './bookings';
import { Costs } from './costs';
import { DaySection } from './day-section';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Trip } from './model';
import { inEuro, money } from './money';
import { NameDialog } from './name-dialog';
import { NowCard } from './now-card';
import { PlaceCard } from './place-card';
import { PlaceLink } from './parts';
import { Plan } from './plan';
import { Things } from './things';
import { TripMap } from './trip-map';
import { Trips } from './trips';
import { addDays, dayWord, sum } from './words';

/** The page for on the way: what is now and next, the rest of today, its map, the codes you need and where you sleep. */
@Component({
  selector: 'ox-trips-today-page',
  imports: [Button, Checkbox, DaySection, DIALOG, FormsModule, NameDialog, NowCard, OxBookingCard, PlaceCard, PlaceLink, TripMap],
  template: `
    <div class="page">
      <div class="parts">
        <div class="stack">
          <ox-trips-now-card [trip]="trip()" />
          <ox-trips-day [trip]="trip()" [where]="day()" />
        </div>
        <div class="stack side">
          <div class="box map"><ox-trips-map [day]="day()" /></div>
          <div class="line wrap">
            @if (trips.mayEdit()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-wallet" label="Add a cost" (onClick)="desk.cost.set({})" /> }
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-book" [label]="written() ? 'Read about today' : 'Write about today'" (onClick)="write()" />
          </div>
          @if (spent()) { <p class="muted">{{ spent() }} spent today. <a class="link strong" [oxPlace]="{ page: 'trip', trip: trip().id, tab: 'costs' }">All costs</a></p> }
          @for (own of booked(); track own.booking.id) {
            <section><h3>{{ own.label }}</h3><ox-booking-card locale="en-GB" [booking]="bookings.card(own.booking)" [openable]="trips.mayEdit()" (onOpen)="desk.booking.set({ id: own.booking.id })" (onCopy)="desk.say('The code is copied')" /></section>
          }
          @if (things.due().length) {
            <section class="box"><header><h3>Do not forget</h3></header>
              <ul>@for (own of things.due(); track own.id) { <li><p-checkbox [binary]="true" [inputId]="'trips-due-' + own.id" [ngModel]="own.done" (ngModelChange)="things.update(own.id, { done: $event })" /><label class="grow" [for]="'trips-due-' + own.id">{{ own.text }}</label><span class="muted small">{{ word(own.due!) }}</span></li> }</ul>
            </section>
          }
        </div>
      </div>
    </div>
    <p-dialog closeAriaLabel="Close" [header]="title()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="!!stop()" (visibleChange)="atlas.selected.set(null)">@if (stop(); as own) { <ox-trips-place-card [trip]="trip()" [stop]="own" /> }</p-dialog>
    <ox-trips-name-dialog />
  `,
  styles: [LOOK, `
    :host { display: block; }
    .parts { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 26rem); align-items: start; gap: 1.25rem 2rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .box { gap: 0; }
    .map { height: 20rem; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.625rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    @container (max-width: 60rem) { .parts { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class TodayPage {
  protected readonly atlas = inject(Atlas);
  protected readonly bookings = inject(Bookings);
  private readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  private readonly journal = inject(Journal);
  private readonly plan = inject(Plan);
  protected readonly things = inject(Things);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  protected readonly day = this.desk.today;
  protected readonly stop = computed(() => this.plan.get(this.atlas.selected()));
  protected readonly title = computed(() => (this.stop() ? this.plan.titleOf(this.stop()!) : ''));
  protected readonly written = computed(() => this.journal.has(this.journal.of(this.trip().id, this.day())));
  protected readonly spent = computed(() => { const today = sum(this.costs.current().filter((own) => own.day === this.day()).map(({ amount, currency }) => inEuro(amount, currency))); return today ? money(today) : ''; });
  protected readonly word = (day: string): string => dayWord(day, this.desk.today());

  /** What you need today, where you sleep, and what comes first tomorrow. */
  protected readonly booked = computed(() => {
    const [trip, today] = [this.trip().id, this.day()];
    const own = this.bookings.of(trip).filter(({ state }) => state !== 'cancelled');
    const on = (day: string) => own.filter(({ kind, from, to }) => kind !== 'hotel' && (from.at.startsWith(day) || (!!to && to.at.startsWith(day))));
    const bed = this.bookings.bed(trip, today);
    const tomorrow = addDays(today, 1);
    return [
      ...on(today).map((booking) => ({ booking, label: 'Today' })),
      ...(bed ? [{ booking: bed, label: 'Tonight' }] : []),
      ...on(tomorrow).filter((booking) => !on(today).includes(booking)).map((booking) => ({ booking, label: 'Tomorrow' })),
    ];
  });

  protected write(): void {
    if (!this.written()) this.journal.writing.set(this.day());
    this.atlas.focus.set(this.day());
    this.desk.open(this.trip().id, 'journal');
  }
}
