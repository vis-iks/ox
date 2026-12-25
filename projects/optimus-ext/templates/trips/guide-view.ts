import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { injectScreen } from 'optimus-ext/app-shell';
import { Atlas } from './atlas';
import { Desk, keep } from './desk';
import { CITIES, dayColor, placeKind } from './kinds';
import { LOOK } from './look';
import type { Guide } from './model';
import { PictureView, PlaceLink } from './parts';
import { type Pin, PlacesMap } from './places-map';
import { Plan } from './plan';
import { Trips } from './trips';
import { Whole } from './whole';
import { count, dayName, sum } from './words';

const START = '2026-01-01';

/** One guide: its places with why to go there, the same places on the map, and buttons to put them in a trip of yours. */
@Component({
  selector: 'ox-trips-guide-view',
  imports: [Button, FormsModule, PictureView, PlaceLink, PlacesMap, Select],
  template: `
    <div class="scroll">
      <div class="column">
        <a class="link small line" [oxPlace]="{ page: 'guides' }"><i class="pi pi-arrow-left" aria-hidden="true"></i>All guides</a>
        <div class="head"><ox-trips-picture [of]="guide().picture" /><div class="on"><h2>{{ guide().title }}</h2><p>{{ city() }}, by {{ guide().by }}</p></div></div>
        <p>{{ guide().about }}</p>
        <div class="box take">
          @if (into().length) {
            <div class="field grow"><label for="trips-guide-trip">Put it in</label><p-select fluid inputId="trips-guide-trip" appendTo="body" optionLabel="name" optionValue="id" [options]="$any(into())" [ngModel]="trip()" (ngModelChange)="trip.set($event)" /></div>
            <div class="field grow"><label for="trips-guide-where">{{ guide().parts.length > 1 ? 'From' : 'On' }}</label><p-select fluid inputId="trips-guide-where" appendTo="body" optionLabel="name" optionValue="id" scrollHeight="16rem" [options]="$any(places())" [ngModel]="where()" (ngModelChange)="where.set($event)" /></div>
            <p-button [label]="'All ' + many() + ' places'" icon="pi pi-plus" (onClick)="take()" />
          }
          <p-button severity="secondary" [outlined]="true" label="Begin a trip with it" (onClick)="desk.trip.set({ city: guide().city, guide: guide().id })" />
        </div>
        @for (part of parts(); track part.name) {
          <section>
            <div class="line"><span class="dot" [style.background]="part.color"></span><h3 class="grow">{{ part.name }}</h3>@if (into().length) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="This part" [ariaLabel]="'Put ' + part.name + ' in ' + tripName()" (onClick)="take($index)" /> }</div>
            <p class="muted">{{ part.text }}</p>
            <ol>
              @for (own of part.places; track own.id) {
                <li [class.lit]="lit() === own.id" (pointerenter)="lit.set(own.id)" (pointerleave)="lit.set(null)">
                  <span class="mark" [style.background]="part.color">{{ own.number }}</span>
                  <ox-trips-picture [of]="own.place.picture" />
                  <div class="grow"><p class="strong">{{ own.place.name }}</p><p class="muted small">{{ own.kind }}</p><p>{{ own.why }}</p></div>
                  @if (into().length) {
                    @if (own.has) { <span class="muted small line"><i class="pi pi-check good" aria-hidden="true"></i>In the plan</span> }
                    @else { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="'Put ' + own.place.name + ' in ' + tripName()" [title]="'Put it in ' + tripName()" (onClick)="one(own.id, own.why)" /> }
                  }
                </li>
              }
            </ol>
          </section>
        }
      </div>
    </div>
    @if (!screen.phone()) { <div class="map"><ox-trips-places-map [label]="'The places of ' + guide().title" [pins]="pins()" [(lit)]="lit" /></div> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); height: 100%; min-height: 0; }
    .scroll { min-height: 0; overflow: auto; }
    .column { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; box-sizing: border-box; max-width: 46rem; margin-inline: auto; padding: 1.25rem 1.5rem 3rem; }
    .head { position: relative; border-radius: var(--p-content-border-radius); overflow: clip; }
    .head ox-trips-picture { height: 14rem; }
    .on { position: absolute; inset: auto 0 0; padding: 3rem 1.25rem 1rem; background: linear-gradient(transparent, rgb(0 0 0 / 65%)); color: #fff; }
    .on h2 { font-size: 1.5rem; }
    .take { display: flex; flex-wrap: wrap; align-items: end; gap: 0.75rem; padding: 1rem; }
    .take .field { flex-basis: 11rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.375rem; }
    li { display: flex; align-items: flex-start; gap: 0.875rem; margin-inline: -0.75rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); }
    .lit { background: var(--p-content-hover-background); }
    li p { overflow-wrap: anywhere; line-height: 1.5; }
    .mark { display: grid; flex: none; place-items: center; width: 1.625rem; height: 1.625rem; border-radius: 50%; color: #fff; font-size: 0.8125rem; font-weight: 700; }
    li ox-trips-picture { flex: none; width: 6rem; height: 4.25rem; border-radius: var(--p-content-border-radius); }
    .map { min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); }
    @media (max-width: 40rem) { :host { grid-template-columns: minmax(0, 1fr); } .column { padding: 1rem 1rem 3rem; } li ox-trips-picture { display: none; } }
  `],
})
export class GuideView {
  private readonly atlas = inject(Atlas);
  protected readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  private readonly whole = inject(Whole);
  protected readonly screen = injectScreen();
  readonly guide = input.required<Guide>();
  protected readonly lit = signal<string | null>(null);
  protected readonly city = computed(() => CITIES[this.guide().city].name);
  protected readonly many = computed(() => sum(this.guide().parts.map(({ places }) => places.length)));

  /** The trips it can go into: those you may change and that are not over, the ones to this city first. */
  protected readonly into = computed(() => this.trips.all().filter((trip) => this.trips.may('edit', trip) && this.trips.phase(trip) !== 'past').sort((a, b) => Number(b.cities.includes(this.guide().city)) - Number(a.cities.includes(this.guide().city))));
  protected readonly trip = linkedSignal(() => this.into()[0]?.id ?? '');
  protected readonly tripName = computed(() => this.trips.get(this.trip())?.name ?? '');
  protected readonly places = computed(() => { const trip = this.trips.get(this.trip()); return trip ? [...trip.lists.map(({ id, name }) => ({ id, name: `${name}, without a day` })), ...this.plan.planned(trip).filter(({ day }) => day >= this.desk.today()).map(({ day, name }) => ({ id: day, name: [dayName(day), name].filter(Boolean).join(', ') }))] : []; });
  protected readonly where = linkedSignal(() => this.places()[0]?.id ?? '');

  protected readonly parts = computed(() => {
    const has = new Set(this.plan.of(this.trip()).map(({ place }) => place));
    let number = 0;
    return this.guide().parts.map((part, at) => ({
      ...part, color: dayColor({ from: START }, `2026-01-${String(at + 1).padStart(2, '0')}`),
      places: part.places.flatMap(({ place, why }) => { const own = this.atlas.place(place); return own ? [{ id: own.id, place: own, why, number: ++number, kind: placeKind(own.kind).name, has: has.has(own.id) }] : []; }),
    }));
  });
  protected readonly pins = computed<readonly Pin[]>(() => this.parts().flatMap(({ color, places }) => places.map(({ id, place, number }) => ({ id, at: place.at, label: place.name, color, number }))));

  protected take(part?: number): void {
    const trip = this.trips.get(this.trip());
    if (!trip) return;
    const undo = keep(this.plan.stops, this.trips.every);
    const added = this.whole.useGuide(trip, this.guide().id, this.where(), part);
    if (!added) this.desk.say(`All of it is in ${trip.name} already`);
    else this.desk.undoable(`${count(added, 'place')} in ${trip.name}`, undo);
  }
  protected one(place: string, why: string): void {
    const [trip, own] = [this.trips.get(this.trip()), this.atlas.place(place)];
    if (!trip || !own) return;
    const undo = keep(this.plan.stops);
    this.plan.add(trip, this.where(), own, { note: why });
    this.desk.undoable(`${own.name} is in ${this.plan.whereWords(trip, this.where())} of ${trip.name}`, undo);
  }
}
