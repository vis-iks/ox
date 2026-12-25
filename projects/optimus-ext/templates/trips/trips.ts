import { Injectable, computed, inject, signal } from '@angular/core';
import { LOOKING, TRIPS } from './data';
import { Desk } from './desk';
import { CITIES, CURRENCY_OF, dayColor } from './kinds';
import type { CityId, Person, Right, Trip } from './model';
import { addDays, count, daysBetween, daysOf } from './words';

/** Where a trip stands: an idea has no days yet. */
export type Phase = 'idea' | 'coming' | 'now' | 'past';

/** Your trips, who goes along and who may do what. Put your API here, and let your server decide the same about rights. */
@Injectable()
export class Trips {
  private readonly desk = inject(Desk);
  readonly every = signal<readonly Trip[]>(TRIPS);
  /** The trips this viewer is in. */
  readonly all = computed(() => this.every().filter((trip) => this.rightOf(trip)));
  readonly looking = signal(LOOKING);
  /** The trip on the screen. */
  readonly current = computed(() => (this.desk.place().page === 'trip' ? this.all().find(({ id }) => id === this.desk.place().trip) : undefined) ?? null);
  readonly mayEdit = computed(() => !!this.current() && this.may('edit', this.current()!));
  readonly owns = computed(() => !!this.current() && this.may('owner', this.current()!));
  /** The days of the trip on the screen. */
  readonly days = computed(() => { const trip = this.current(); return trip?.from && trip.to ? daysOf(trip.from, trip.to) : []; });

  get(id: string | null | undefined): Trip | null {
    return this.every().find((own) => own.id === id) ?? null;
  }
  phase({ from, to }: Pick<Trip, 'from' | 'to'>): Phase {
    const today = this.desk.today();
    return !from || !to ? 'idea' : from > today ? 'coming' : to < today ? 'past' : 'now';
  }
  /** Those in one phase: the next one first, and of the past the last one first. */
  in(phase: Phase): readonly Trip[] {
    const own = this.all().filter((trip) => this.phase(trip) === phase);
    return own.sort((a, b) => (phase === 'past' ? -1 : 1) * (a.from ?? a.name).localeCompare(b.from ?? b.name));
  }
  rightOf(trip: Trip, person = this.desk.viewer()): Right | null {
    return trip.members.find((own) => own.person === person)?.right ?? null;
  }
  may(what: 'edit' | 'owner', trip: Trip): boolean {
    const right = this.rightOf(trip);
    return right === 'owner' || (what === 'edit' && right === 'edit');
  }
  /** Those who go along: who may only look stays at home. */
  travellers(trip: Trip): readonly string[] {
    return trip.members.filter(({ right }) => right !== 'look').map(({ person }) => person);
  }
  color(trip: Trip, where: string): string {
    return dayColor(/^\d/.test(where) ? trip : { from: null }, where);
  }

  update(id: string, patch: Partial<Trip>): void {
    this.every.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  add(draft: Pick<Trip, 'name' | 'cities' | 'from' | 'to' | 'members' | 'budget'>): Trip {
    const country = CITIES[draft.cities[0]].country;
    const made: Trip = { ...draft, id: this.desk.id('trip'), picture: PICTURES[draft.cities[0]] ?? ['road', 'day'], lists: [{ id: 'maybe', name: 'Maybe' }], currency: CURRENCY_OF[country] ?? 'EUR', note: '', names: {}, begins: {}, means: country === 'Scotland' ? 'car' : 'transit', open: false };
    this.every.update((all) => [...all, made]);
    return made;
  }

  // Who may do what.
  setRight(trip: Trip, person: string, right: Right): void {
    if (!this.may('owner', trip) || right === 'owner') return;
    this.update(trip.id, { members: trip.members.map((own) => (own.person === person ? { ...own, right } : own)) });
  }
  /** Who has this address; somebody new gets the name that is in it. */
  known(email: string): Person {
    const known = this.desk.people().find((own) => own.email.toLowerCase() === email.toLowerCase());
    if (known) return known;
    const person = { id: this.desk.id('person'), name: nameFrom(email), email, phone: '' };
    this.desk.people.update((all) => [...all, person]);
    return person;
  }
  invite(trip: Trip, email: string, right: Right): string {
    const person = this.known(email);
    if (!trip.members.some((own) => own.person === person.id)) {
      this.update(trip.id, { members: [...trip.members, { person: person.id, right }] });
      this.welcome(trip, [{ person: person.id, right }]);
    }
    return person.name;
  }
  /** Tells people that a trip is shared with them. */
  welcome(trip: Trip, members = trip.members): void {
    for (const { person, right } of members) this.desk.tell([person], 'share-alt', `${this.desk.me().name.split(' ')[0]} shared ${trip.name} with you`, right === 'look' ? 'You can look, vote and write.' : 'You can change the plan together.', { page: 'trip', trip: trip.id, tab: 'plan' });
  }
  leave(trip: Trip, person: string): void {
    const were = trip.members;
    this.update(trip.id, { members: were.filter((own) => own.person !== person) });
    this.desk.undoable(`${this.desk.person(person).name} is no longer in this trip`, () => this.update(trip.id, { members: were }));
  }

  // Lists of places without a day.
  addList(trip: Trip, name: string): string {
    const id = this.desk.id('list');
    this.update(trip.id, { lists: [...trip.lists, { id, name }] });
    return id;
  }
  renameList(trip: Trip, id: string, name: string): void {
    this.update(trip.id, { lists: trip.lists.map((own) => (own.id === id ? { ...own, name } : own)) });
  }
  nameDay(trip: Trip, day: string, name: string): void {
    this.update(trip.id, { names: { ...trip.names, [day]: name.trim() } });
  }
  beginAt(trip: Trip, day: string, at: string): void {
    this.update(trip.id, { begins: { ...trip.begins, [day]: at } });
  }
  lasts(trip: Trip): string {
    return trip.from && trip.to ? count(daysBetween(trip.from, trip.to) + 1, 'day') : '';
  }
}

/** The names and hours of the days, when the first day moves. */
export const shifted = (byDay: Readonly<Record<string, string>>, days: number): Readonly<Record<string, string>> => Object.fromEntries(Object.entries(byDay).map(([day, own]) => [addDays(day, days), own]));
/** `noor.jansen@post.example` becomes Noor Jansen. */
export const nameFrom = (email: string): string => email.split('@')[0].split(/[._-]+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
/** The picture of a new trip, by where it goes first. */
export const PICTURES: Readonly<Partial<Record<CityId, Trip['picture']>>> = { tokyo: ['tower', 'dusk'], kyoto: ['temple', 'mist'], nara: ['gate', 'day'], lisbon: ['street', 'gold'], porto: ['bridge', 'dusk'], douro: ['hills', 'gold'], edinburgh: ['castle', 'mist'], highlands: ['road', 'mist'], skye: ['sea', 'mist'], glasgow: ['hall', 'gold'], newyork: ['skyline', 'night'] };
