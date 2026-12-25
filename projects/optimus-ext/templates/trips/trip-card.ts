import { Component, computed, inject, input } from '@angular/core';
import { Bookings } from './bookings';
import { Costs } from './costs';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Trip, Whereabouts } from './model';
import { inEuro, money } from './money';
import { Faces, PictureView, PlaceLink } from './parts';
import { Plan } from './plan';
import { Things } from './things';
import { Trips } from './trips';
import { away, count, daysBetween, span, sum } from './words';

/** A trip on the first page: its picture, when it is, who goes, and what still has to be done for it. */
@Component({
  selector: 'ox-trips-card',
  imports: [Faces, PictureView, PlaceLink],
  template: `
    <a [oxPlace]="place()" [class.wide]="wide()">
      <ox-trips-picture [of]="trip().picture" />
      <span class="text">
        <span class="muted small">{{ when() }}</span>
        <strong>{{ trip().name }}</strong>
        <span class="muted small">{{ facts() }}</span>
        @if (left().length) { <span class="left small">@for (own of left(); track own.text) { <span class="line"><i [class]="own.icon" aria-hidden="true"></i>{{ own.text }}</span> }</span> }
        <ox-trips-faces [ids]="people()" />
      </span>
    </a>
  `,
  styles: [LOOK, `
    :host { display: grid; container-type: inline-size; }
    a { display: grid; grid-template-rows: auto 1fr; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); overflow: clip; color: inherit; text-decoration: none; transition: box-shadow 150ms; }
    a:hover { box-shadow: var(--p-overlay-popover-shadow); }
    a:hover strong { color: var(--p-primary-color); }
    ox-trips-picture { height: 10rem; }
    .text { display: grid; align-content: start; justify-items: start; gap: 0.25rem; min-width: 0; padding: 0.875rem 1rem 1rem; }
    strong { font-size: 1.125rem; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
    .left { display: grid; gap: 0.25rem; margin-top: 0.375rem; }
    .left .pi { color: light-dark(var(--p-orange-600), var(--p-orange-400)); font-size: 0.875rem; }
    ox-trips-faces { margin-top: 0.5rem; }
    @container (min-width: 38rem) {
      .wide { grid-template: 1fr / minmax(0, 1.2fr) minmax(0, 1fr); }
      .wide ox-trips-picture { height: 100%; min-height: 15rem; }
      .wide .text { align-content: center; padding: 1.5rem; }
      .wide strong { font-size: 1.5rem; }
    }
  `],
})
export class TripCard {
  private readonly bookings = inject(Bookings);
  private readonly costs = inject(Costs);
  private readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly things = inject(Things);
  private readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  /** Fills a row, with the picture at the left. */
  readonly wide = input(false);
  private readonly phase = computed(() => this.trips.phase(this.trip()));
  protected readonly place = computed<Whereabouts>(() => ({ page: 'trip', trip: this.trip().id, tab: this.phase() === 'now' ? 'today' : this.phase() === 'past' ? 'journal' : 'plan' }));
  protected readonly people = computed(() => this.trip().members.map(({ person }) => person));

  protected readonly when = computed(() => {
    const [{ from, to }, today] = [this.trip(), this.desk.today()];
    if (!from || !to) return 'An idea';
    const days = span(from, to);
    return this.phase() === 'now' ? `Day ${daysBetween(from, today) + 1} of ${daysBetween(from, to) + 1}, ${days}` : this.phase() === 'coming' ? `${days}, ${away(from, today)}` : `${days} ${to.slice(0, 4)}, ${away(to, today)}`;
  });
  protected readonly facts = computed(() => {
    const trip = this.trip();
    const places = new Set(this.plan.of(trip.id).flatMap(({ place }) => place ?? [])).size;
    const spent = sum(this.costs.of(trip.id).map(({ amount, currency }) => inEuro(amount, currency)));
    return [this.trips.lasts(trip), count(places, 'place'), spent ? money(Math.round(spent)) : ''].filter(Boolean).join(' · ');
  });
  /** What is not ready yet, of a trip to come. */
  protected readonly left = computed(() => {
    if (this.phase() !== 'coming') return [];
    const trip = this.trip();
    const held = this.bookings.of(trip.id).filter(({ state }) => state === 'held' || state === 'waiting').length;
    const wrong = this.plan.warningsFor(trip).filter(({ kind }) => kind !== 'hold').length;
    const open = this.things.all().filter((own) => own.trip === trip.id && own.list === 'do' && !own.done && (own.who === null || own.who === this.desk.viewer())).length;
    return [
      ...(held ? [{ icon: 'pi pi-hourglass', text: `${count(held, 'booking')} to confirm` }] : []),
      ...(wrong ? [{ icon: 'pi pi-exclamation-triangle', text: `${count(wrong, 'thing')} in the plan to look at` }] : []),
      ...(open ? [{ icon: 'pi pi-check-square', text: `${count(open, 'thing')} for you to do` }] : []),
    ];
  });
}
