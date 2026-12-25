import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { GUIDES } from './data-guides';
import { Desk } from './desk';
import { GuideCard } from './guide-card';
import { CITIES } from './kinds';
import { LOOK } from './look';
import { type Pin, PlacesMap } from './places-map';
import { TripCard } from './trip-card';
import { PlaceLink } from './parts';
import { Trips } from './trips';

const HUE = { now: 'var(--p-rose-600)', coming: 'var(--p-sky-600)', idea: 'var(--p-amber-700)', past: 'var(--p-slate-500)' } as const;
const WORDS = { now: 'You are here', coming: 'To come', idea: 'An idea', past: 'Been there' } as const;

/** Your trips: the one you are on, those that come, ideas, and where you have been. */
@Component({
  selector: 'ox-trips-home',
  imports: [Button, GuideCard, OxEmptyState, PlaceLink, PlacesMap, TripCard],
  template: `
    <div class="page">
      @for (trip of trips.in('now'); track trip.id) { <section><h2>Now</h2><ox-trips-card [trip]="trip" [wide]="true" /></section> }
      <section>
        <div class="line"><h2 class="grow">To come</h2></div>
        @if (trips.in('coming').length) { <div class="cards" [class.one]="trips.in('coming').length === 1">@for (trip of trips.in('coming'); track trip.id) { <ox-trips-card [trip]="trip" [wide]="trips.in('coming').length === 1" /> }</div> }
        @else { <ox-empty-state compact icon="pi pi-map" title="Nothing planned" text="Where do you want to go?" actionLabel="New trip" (onAction)="desk.trip.set({})" /> }
      </section>
      <div class="both">
        <section>
          <h2>Ideas and past trips</h2>
          <div class="cards">
            @for (trip of rest(); track trip.id) { <ox-trips-card [trip]="trip" /> } @empty { <p class="muted">Nothing here yet.</p> }
          </div>
        </section>
        <section>
          <h2>On the map</h2>
          <div class="box map"><ox-trips-places-map label="Where your trips go" [pins]="pins()" (onPick)="open($event)" /></div>
          <ul class="line wrap small muted">@for (own of legend(); track own.name) { <li class="line"><span class="dot" [style.background]="own.color"></span>{{ own.name }}</li> }</ul>
        </section>
      </div>
      <section>
        <div class="line"><h2 class="grow">Ideas from guides</h2><a class="link strong" [oxPlace]="{ page: 'guides' }">All guides</a></div>
        <div class="cards">@for (guide of guides; track guide.id) { <ox-trips-guide-card [guide]="guide" /> }</div>
      </section>
      <p><p-button severity="secondary" [outlined]="true" icon="pi pi-plus" label="New trip" (onClick)="desk.trip.set({})" /></p>
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .page { gap: 2rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.875rem; min-width: 0; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr)); gap: 1rem; }
    .cards.one { grid-template-columns: minmax(0, 1fr); }
    .both { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 2rem 1.5rem; }
    .map { height: 21rem; }
    .wrap { gap: 0.25rem 1rem; }
    @container (max-width: 56rem) { .both { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class HomePage {
  protected readonly desk = inject(Desk);
  protected readonly trips = inject(Trips);
  protected readonly guides = GUIDES.slice(0, 4);
  protected readonly rest = computed(() => [...this.trips.in('idea'), ...this.trips.in('past')]);
  protected readonly pins = computed<readonly Pin[]>(() => this.trips.all().flatMap((trip) => { const phase = this.trips.phase(trip); return trip.cities.map((city) => ({ id: `${trip.id} ${city}`, at: CITIES[city].at, label: `${CITIES[city].name}, ${trip.name}`, color: HUE[phase], icon: phase === 'past' ? 'pi pi-check' : phase === 'idea' ? 'pi pi-star' : 'pi pi-map-marker' })); }));
  protected readonly legend = computed(() => (['now', 'coming', 'idea', 'past'] as const).filter((phase) => this.trips.in(phase).length).map((phase) => ({ name: WORDS[phase], color: HUE[phase] })));

  protected open(id: string): void {
    this.desk.open(id.split(' ')[0]);
  }
}
