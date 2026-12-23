import { Component, computed, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete, type AutoCompleteCompleteEvent } from '@openng/optimus-ui/autocomplete';
import { type Disruption, OxDisruptionBanner } from 'optimus-ext/disruption-banner';
import { type LngLat, haversineDistance } from 'optimus-ext/geo';
import { type JourneyCardData, OxJourneyCard } from 'optimus-ext/journey-card';
import { type JourneyAmenity, type JourneyFact, type JourneyLeg, type JourneyStop, OxJourneyTimeline, isOwnWay } from 'optimus-ext/journey-timeline';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OxStopList } from 'optimus-ext/stop-list';
import type { TransitTime } from 'optimus-ext/transit-line';

interface Station {
  readonly name: string;
  readonly position: LngLat;
}

/** One way to get there: its legs for the timeline, and what the card says of them. */
export interface Journey {
  readonly id: string;
  readonly legs: readonly JourneyLeg[];
  readonly card: JourneyCardData;
}

const STATIONS: readonly Station[] = [
  { name: 'Amersfoort Centraal', position: [5.3745, 52.1536] },
  { name: 'Amsterdam Centraal', position: [4.9003, 52.3789] },
  { name: 'Arnhem Centraal', position: [5.9009, 51.9851] },
  { name: 'Den Haag Centraal', position: [4.3247, 52.0805] },
  { name: 'Eindhoven Centraal', position: [5.4814, 51.4433] },
  { name: 'Gouda', position: [4.7043, 52.0175] },
  { name: 'Groningen', position: [6.5646, 53.2106] },
  { name: 'Leiden Centraal', position: [4.4817, 52.1661] },
  { name: 'Rotterdam Centraal', position: [4.4689, 51.925] },
  { name: 'Utrecht Centraal', position: [5.1101, 52.0894] },
  { name: 'Zwolle', position: [6.0919, 52.5047] },
];

const DISRUPTIONS: readonly (Disruption & { readonly at: readonly string[] })[] = [
  { id: 'works', title: 'Gouda', detail: 'Works on the track, trains take 10 minutes longer', severity: 'warn', at: ['Gouda'] },
  { id: 'lift', title: 'Utrecht Centraal', detail: 'The lift to platform 18 is out of order', severity: 'info', at: ['Utrecht Centraal'] },
  { id: 'storm', title: 'Groningen – Zwolle', detail: 'Fewer trains because of the storm', severity: 'danger', at: ['Groningen', 'Zwolle'] },
];

/** What an intercity has, for its details. */
const FACTS: readonly JourneyFact[] = [
  { label: 'Carriages', value: '6' },
  { label: 'Seats', value: '571' },
  { label: 'Bicycles', value: '6' },
];
const AMENITIES: readonly JourneyAmenity[] = [
  { label: 'Wi-Fi', icon: 'pi pi-wifi' },
  { label: 'Power sockets', icon: 'pi pi-bolt' },
  { label: 'Toilet', short: 'WC' },
];

/** The journeys start here: 08:12, in minutes after midnight. */
const FIRST = 8 * 60 + 12;
const time = (minutes: number, delay: number | null = 0): TransitTime => ({
  planned: `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
  delay,
});
/** Minutes by train, near enough for an example. */
const ride = (a: Station, b: Station): number => Math.round(6 + haversineDistance(a.position, b.position) / 1700);
const stationOf = (name: string): Station => STATIONS.find((station) => station.name === name) ?? STATIONS[0];

/** Where to change: the station that makes the smallest detour. */
function viaOf(from: Station, to: Station): Station {
  const detour = (via: Station): number => haversineDistance(from.position, via.position) + haversineDistance(via.position, to.position);
  return STATIONS.filter((station) => station !== from && station !== to).reduce((best, station) => (detour(station) < detour(best) ? station : best));
}

/** What the card says, read from the legs. */
export function cardOf(legs: readonly JourneyLeg[], minutes: number, more: Partial<JourneyCardData> = {}): JourneyCardData {
  const rides = legs.filter((leg) => !isOwnWay(leg.mode));
  return {
    departure: legs[0].from.time,
    arrival: legs[legs.length - 1].to.time,
    durationMin: minutes,
    transfers: Math.max(0, rides.length - 1),
    legs: legs.map((leg) => ({ mode: leg.mode, line: isOwnWay(leg.mode) ? `${leg.durationMin} min` : leg.line, cancelled: leg.cancelled })),
    platform: rides[0]?.from.platform,
    plannedPlatform: rides[0]?.from.plannedPlatform,
    crowding: rides[0]?.crowding,
    cancelled: rides.some((leg) => leg.cancelled),
    ...more,
  };
}

/** Made-up journeys between two stations. This is where your journey planner comes in. */
export function plan(from: string, to: string): readonly Journey[] {
  if (from === to) return [];
  const [a, b] = [stationOf(from), stationOf(to)];
  const via = viaOf(a, b);
  const [direct, one, two] = [ride(a, b), ride(a, via), ride(via, b)];
  const fare = (km: number): string => new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' }).format(2.6 + km * 0.17);
  const price = fare(haversineDistance(a.position, b.position) / 1000);
  const stop = (station: Station, at: TransitTime, platform: string, plannedPlatform = platform): JourneyStop => ({ name: station.name, time: at, platform, plannedPlatform });
  const journey = (id: string, legs: readonly JourneyLeg[], minutes: number, more: Partial<JourneyCardData> = {}): Journey => ({ id, legs, card: cardOf(legs, minutes, { fare: price, ...more }) });
  const intercity = (start: number, cancelled: boolean): readonly JourneyLeg[] => [
    {
      mode: 'train',
      line: 'Intercity',
      headsign: b.name,
      operator: 'NS',
      from: stop(a, time(start, cancelled ? null : 0), '7'),
      to: stop(b, time(start + direct, cancelled ? null : 0), '11'),
      durationMin: direct,
      stops: [{ name: via.name, time: time(start + Math.round((direct * one) / (one + two)), cancelled ? null : 0), platform: '3' }],
      crowding: cancelled ? null : 2,
      cancelled,
      facts: cancelled ? [] : FACTS,
      amenities: cancelled ? [] : AMENITIES,
    },
  ];
  const changeAt = FIRST + 9 + one + 7;
  const metroAt = FIRST + 24;
  return [
    journey('direct', intercity(FIRST, false), direct),
    journey(
      'change',
      [
        { mode: 'train', line: 'Sprinter', headsign: via.name, operator: 'NS', from: stop(a, time(FIRST + 9, 3), '4', '5'), to: stop(via, time(FIRST + 9 + one, 3), '2'), durationMin: one, crowding: 1 },
        { mode: 'train', line: 'Intercity', headsign: b.name, operator: 'NS', from: stop(via, time(changeAt), '6'), to: stop(b, time(changeAt + two), '14'), durationMin: two, crowding: 3, transferMin: 4, facts: FACTS, amenities: AMENITIES },
      ],
      changeAt + two - FIRST - 9,
    ),
    journey('cancelled', intercity(FIRST + 15, true), direct, { fare: null }),
    journey(
      'metro',
      [
        { mode: 'walk', from: { name: a.name, time: time(metroAt) }, to: { name: 'City Hall', time: time(metroAt + 6) }, durationMin: 6, distance: 480, waitMin: 2 },
        { mode: 'metro', line: '51', headsign: 'South', from: { name: 'City Hall', time: time(metroAt + 8) }, to: { name: 'South', time: time(metroAt + 17) }, durationMin: 9, stops: [{ name: 'Market Square', time: time(metroAt + 12) }], crowding: 1 },
        { mode: 'train', line: 'Intercity', headsign: b.name, operator: 'NS', from: stop({ ...a, name: 'South' }, time(metroAt + 25), '1'), to: stop(b, time(metroAt + 25 + direct), '9'), durationMin: direct, crowding: 1, transferMin: 3, waitMin: 5, facts: FACTS, amenities: AMENITIES },
      ],
      25 + direct,
    ),
  ];
}

/**
 * Planning a journey: from and to with suggestions, the disruptions on the way, the journeys to choose from
 * and the chosen one from stop to stop. Replace `STATIONS`, `DISRUPTIONS` and `plan()` with your own journey planner.
 */
@Component({
  selector: 'ox-transit-page',
  imports: [AutoComplete, FormsModule, OX_PAGE_LAYOUT_IMPORTS, OxDisruptionBanner, OxJourneyCard, OxJourneyTimeline, OxStopList],
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .search { display: grid; align-content: start; gap: 1rem; padding: 1rem 0.75rem; }
    ul { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
    .none { margin: 0; color: var(--p-text-muted-color); }
    .head { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1.5rem; border-bottom: 1px solid var(--p-content-border-color); }
    h2 { min-width: 0; margin: 0; font-size: 1.125rem; font-weight: 600; overflow-wrap: anywhere; }
    .trip { max-width: 42rem; padding: 1rem 1.5rem; }
  `,
  template: `
    <ox-page-layout side="wide" narrow="one" [(view)]="view">
      <div oxPageSide class="search">
        <ox-stop-list [stops]="ends" actionLabel="Swap from and to" startLabel="From" endLabel="To" (onAction)="swap()">
          <ng-template #stop let-end>
            <p-autocomplete
              fluid
              forceSelection
              completeOnFocus
              [ngModel]="end === 'from' ? from() : to()"
              (ngModelChange)="set(end, $event)"
              [suggestions]="suggestions()"
              (completeMethod)="search($event)"
              [ariaLabel]="end === 'from' ? 'From' : 'To'"
              [placeholder]="end === 'from' ? 'From' : 'To'"
            />
          </ng-template>
        </ox-stop-list>
        <ox-disruption-banner [items]="disruptions()" [limit]="1" />
        @if (journeys().length) {
          <ul aria-label="Journeys">
            @for (item of journeys(); track item.id) {
              <li><ox-journey-card [journey]="item.card" selectable [selected]="item.id === chosen()?.id" (onSelect)="choose(item)" /></li>
            }
          </ul>
        } @else {
          <p class="none">{{ complete() ? 'You are there already.' : 'Choose where you leave from and where you go.' }}</p>
        }
      </div>
      <section oxPageMain flush aria-label="The chosen journey">
        <header class="head">
          <button type="button" oxPageBack aria-label="Back to the journeys"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
          @if (chosen()) {
            <h2>{{ from() }} – {{ to() }}</h2>
          }
        </header>
        @if (chosen(); as journey) {
          <div class="trip"><ox-journey-timeline [legs]="journey.legs" showSummary /></div>
        }
      </section>
    </ox-page-layout>
  `,
})
export class TransitPage {
  readonly ends = ['from', 'to'] as const;
  readonly from = signal<string | null>('Rotterdam Centraal');
  readonly to = signal<string | null>('Utrecht Centraal');
  readonly view = signal<'side' | 'main'>('side');
  readonly suggestions = signal<string[]>([]);

  /** Both ends are stations: while someone types, a field has only part of a name. */
  readonly complete = computed(() => [this.from(), this.to()].every((name) => STATIONS.some((station) => station.name === name)));
  readonly journeys = computed(() => (this.complete() ? plan(this.from() ?? '', this.to() ?? '') : []));
  /** The first one until another is chosen, and again for another search. */
  readonly chosen = linkedSignal<Journey | null>(() => this.journeys()[0] ?? null);
  /** Those at a station that one of the journeys passes. */
  readonly disruptions = computed(() => {
    const passed = new Set(this.journeys().flatMap((item) => item.legs.flatMap((leg) => [leg.from, ...(leg.stops ?? []), leg.to].map((stop) => stop.name))));
    return DISRUPTIONS.filter((item) => item.at.some((name) => passed.has(name)));
  });

  search(event: AutoCompleteCompleteEvent): void {
    const words = event.query.toLowerCase().split(/\s+/).filter(Boolean);
    this.suggestions.set(STATIONS.map((station) => station.name).filter((name) => words.every((word) => name.toLowerCase().includes(word))));
  }

  set(end: 'from' | 'to', name: string | null): void {
    (end === 'from' ? this.from : this.to).set(name);
  }

  swap(): void {
    const from = this.from();
    this.from.set(this.to());
    this.to.set(from);
  }

  choose(journey: Journey): void {
    this.chosen.set(journey);
    this.view.set('main');
  }
}
