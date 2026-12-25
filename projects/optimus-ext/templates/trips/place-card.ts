import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxBookingCard } from 'optimus-ext/booking-card';
import { OxOpeningHours } from 'optimus-ext/opening-hours';
import { Atlas } from './atlas';
import { Bookings } from './bookings';
import { Desk } from './desk';
import { CURRENCY_OF, placeKind } from './kinds';
import { LOOK } from './look';
import type { Stop, Trip } from './model';
import { money } from './money';
import { Nearby } from './nearby';
import { Faces, PictureView } from './parts';
import { Plan } from './plan';
import { Remarks } from './remarks';
import { StopWhen } from './stop-when';
import { Trips } from './trips';
import { isDay, timeOf, toDate } from './words';

/** Everything about one stop: what it is, whether it is open when you are there, who wants it, and what you say about it. */
@Component({
  selector: 'ox-trips-place-card',
  imports: [Button, Faces, FormsModule, Nearby, OxBookingCard, OxOpeningHours, PictureView, Remarks, StopWhen, Textarea],
  template: `
    @let own = place();
    @if (own) { <ox-trips-picture [of]="own.picture" /> }
    @if (own) {
      <div>
        <p class="muted small">{{ facts() }}</p>
        <p class="about">{{ own.about }}</p>
      </div>
    }
    @if (warning(); as warning) { <p class="warning small"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ warning.text }}</p> }
    <div class="line wrap">
      <p-button size="small" severity="secondary" [outlined]="true" [icon]="wanted() ? 'pi pi-heart-fill' : 'pi pi-heart'" [label]="wanted() ? 'You want this' : 'I want this'" [attr.aria-pressed]="wanted()" (onClick)="plan.vote(stop().id)" />
      @if (stop().votes.length) { <ox-trips-faces [ids]="stop().votes" /> }
    </div>
    @if (booking(); as booking) { <ox-booking-card [booking]="bookings.card(booking)" locale="en-GB" (onOpen)="desk.booking.set({ id: booking.id })" [openable]="trips.mayEdit()" (onCopy)="desk.say('The code is copied')" /> }
    @if (trips.mayEdit()) { <ox-trips-stop-when [trip]="trip()" [stop]="stop()" /> }
    @if (own?.hours) {
      <section><h3>Opening hours</h3>
        @if (there()) { <p class="small good">{{ there() }}</p> }
        <ox-opening-hours collapsible locale="en-GB" [hours]="own!.hours!" [exceptions]="own!.closed ?? []" [now]="at()" [firstDay]="1" />
      </section>
    }
    <section><h3><label for="trips-card-note">Note</label></h3>
      @if (trips.mayEdit()) { <textarea pTextarea id="trips-card-note" fluid rows="2" placeholder="What to remember: tickets, a dish, a tip" [autoResize]="true" [ngModel]="note()" (ngModelChange)="note.set($event)" (blur)="saveNote()"></textarea> }
      @else { <p [class.muted]="!stop().note">{{ stop().note || 'Nothing noted' }}</p> }
    </section>
    <section><h3>What the others say</h3><ox-trips-remarks [stop]="stop()" /></section>
    @if (own && trips.mayEdit()) { <section><h3>Close by</h3><ox-trips-nearby [trip]="trip()" [stop]="stop()" [place]="own" /></section> }
    @if (trips.mayEdit()) {
      <div class="line wrap last">
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-wallet" label="Add a cost" (onClick)="desk.cost.set({ booking: stop().booking })" />
        <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Take it out" (onClick)="plan.remove(stop().id)" />
      </div>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.125rem; }
    ox-trips-picture { height: 11rem; border-radius: var(--p-content-border-radius); }
    .about { margin-top: 0.25rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .warning { display: flex; align-items: baseline; gap: 0.625rem; padding: 0.625rem 0.75rem; border-radius: var(--p-content-border-radius); background: light-dark(var(--p-orange-50), color-mix(in srgb, var(--p-orange-400) 16%, transparent)); color: light-dark(var(--p-orange-800), var(--p-orange-200)); }
    .last { justify-content: space-between; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
  `],
})
export class PlaceCard {
  private readonly atlas = inject(Atlas);
  protected readonly bookings = inject(Bookings);
  protected readonly desk = inject(Desk);
  protected readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  readonly stop = input.required<Stop>();
  protected readonly place = computed(() => this.atlas.place(this.stop().place));
  protected readonly booking = computed(() => this.bookings.get(this.stop().booking));
  protected readonly wanted = computed(() => this.stop().votes.includes(this.desk.viewer()));
  protected readonly note = linkedSignal(() => this.stop().note);
  protected readonly warning = computed(() => this.plan.warnings().find(({ stop }) => stop === this.stop().id) ?? null);
  protected readonly facts = computed(() => {
    const own = this.place()!;
    const city = this.atlas.city(own.city);
    const ticket = own.ticket === undefined ? '' : own.ticket ? `${money(own.ticket, CURRENCY_OF[city.country] ?? 'EUR')} to get in` : 'Free';
    return [placeKind(own.kind).name, own.address, ticket].filter(Boolean).join(' · ');
  });
  private readonly slot = computed(() => this.plan.days().find(({ day }) => day === this.stop().where)?.slots.find(({ stop }) => stop.id === this.stop().id) ?? null);
  /** When you are there; what is open is said for that moment. */
  protected readonly at = computed(() => {
    const slot = this.slot();
    if (!slot || !isDay(this.stop().where)) return this.desk.now();
    const day = toDate(this.stop().where);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, slot.start);
  });
  protected readonly there = computed(() => {
    const slot = this.slot();
    const warning = this.warning();
    return !slot || (warning && ['closed', 'early', 'shuts'].includes(warning.kind)) ? '' : `Open while you are there, from ${timeOf(slot.start)} to ${timeOf(slot.end)}`;
  });

  protected saveNote(): void {
    const note = this.note().trim();
    if (note !== this.stop().note) this.plan.update(this.stop().id, { note });
  }
}
