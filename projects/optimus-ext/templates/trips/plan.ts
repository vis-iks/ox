import { Injectable, computed, inject, signal } from '@angular/core';
import type { LngLat } from 'optimus-ext/geo';
import type { ItineraryMove, ItineraryStep } from 'optimus-ext/itinerary';
import { Atlas } from './atlas';
import { Bookings } from './bookings';
import { STOPS } from './data';
import { type Slot, type Spot, dayTotals, planDay } from './day';
import { Desk, keep } from './desk';
import type { Booking, Place, Stop, Trip } from './model';
import { type Sorted, shortestOrder } from './order';
import { Trips } from './trips';
import { type Warning, bedWarnings, hoursOn, nightsWithoutBed, warningsOf } from './warnings';
import { addDays, count, dayName, daysBetween, daysOf, distance, isDay, lasting, minutesOf } from './words';

/** A day of the trip, worked out. */
export interface PlannedDay {
  readonly day: string;
  readonly number: number;
  readonly name: string;
  readonly begin: string;
  readonly color: string;
  readonly slots: readonly Slot[];
  readonly totals: ReturnType<typeof dayTotals>;
  readonly warnings: readonly Warning[];
  /** Where you sleep; `null` when there is nothing yet, and for the last day. */
  readonly bed: Booking | null;
  readonly night: boolean;
}

/** How early to be there: before a flight, a train. */
const EARLY: Readonly<Partial<Record<Booking['kind'], number>>> = { plane: 90, train: 10, bus: 10, ferry: 30 };

/** The places of every trip and the days they are on: what comes after what, when, and what will not work. */
@Injectable()
export class Plan {
  private readonly atlas = inject(Atlas);
  private readonly bookings = inject(Bookings);
  private readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  readonly stops = signal<readonly Stop[]>(STOPS);
  /** Warnings that somebody has seen and does not mind. */
  readonly ignored = signal<ReadonlySet<string>>(new Set());

  /** The stops of the trip on the screen, by day or list. */
  readonly byWhere = computed(() => {
    const [trip, found] = [this.trips.current(), new Map<string, Spot[]>()];
    for (const stop of this.stops()) if (stop.trip === trip?.id) found.set(stop.where, [...(found.get(stop.where) ?? []), this.spot(stop)]);
    return found;
  });
  readonly days = computed<readonly PlannedDay[]>(() => { const trip = this.trips.current(); return trip ? this.planned(trip) : []; });
  /** What will not work in this trip, day by day. */
  readonly warnings = computed(() => { const trip = this.trips.current(); return trip && this.trips.phase(trip) !== 'past' ? this.warningsFor(trip, this.days()).filter(({ id }) => !this.ignored().has(`${trip.id} ${id}`)) : []; });
  /** Every place that is in this trip already. */
  readonly used = computed<ReadonlySet<string>>(() => new Set(this.stops().filter((own) => own.trip === this.trips.current()?.id).flatMap(({ place }) => place ?? [])));

  of(trip: string): readonly Stop[] {
    return this.stops().filter((own) => own.trip === trip);
  }
  get(id: string | null | undefined): Stop | null {
    return (id && this.stops().find((own) => own.id === id)) || null;
  }
  titleOf(stop: Stop): string {
    return stop.title || this.bookings.get(stop.booking)?.title || this.atlas.place(stop.place)?.name || 'Note';
  }

  /** Looks up what a stop is about. */
  spot(stop: Stop): Spot {
    const booking = this.bookings.get(stop.booking);
    const place = this.atlas.place(stop.place);
    const at = place?.at ?? null;
    const moves = !!booking && !!booking.to && !stop.part && booking.kind !== 'hotel' && booking.kind !== 'car' && booking.from.at.slice(0, 10) === booking.to.at.slice(0, 10);
    const exit: LngLat | null = moves ? this.atlas.place(booking.to!.place)?.at ?? at : at;
    return {
      stop, place, booking, title: this.titleOf(stop), enter: stop.part === 'to' ? null : at, exit: stop.part === 'from' && booking?.kind === 'plane' ? null : exit,
      fixed: stop.at ? minutesOf(stop.at) : null, early: stop.at && booking && stop.part !== 'to' ? EARLY[booking.kind] ?? 0 : 0,
      minutes: moves ? Math.max(0, minutesOf(booking.to!.at.slice(11)) - minutesOf(booking.from.at.slice(11))) : stop.minutes,
    };
  }
  spotsOf(trip: Trip, where: string): readonly Spot[] {
    return trip.id === this.trips.current()?.id ? this.byWhere().get(where) ?? [] : this.stops().filter((own) => own.trip === trip.id && own.where === where).map((own) => this.spot(own));
  }
  beginOf(trip: Trip, day: string): string {
    return trip.begins[day] ?? '09:00';
  }
  /** Every day of a trip, worked out. */
  planned(trip: Trip): readonly PlannedDay[] {
    if (!trip.from || !trip.to) return [];
    return daysOf(trip.from, trip.to).map((day, at, all) => {
      const begin = this.beginOf(trip, day);
      const slots = planDay(this.spotsOf(trip, day), begin, trip.means);
      return { day, number: at + 1, name: trip.names[day] ?? '', begin, color: this.trips.color(trip, day), slots, totals: dayTotals(slots), warnings: warningsOf(day, slots), bed: this.bookings.bed(trip.id, day), night: at < all.length - 1 };
    });
  }
  /** What will not work, in the order of the days. */
  warningsFor(trip: Trip, days = this.planned(trip)): readonly Warning[] {
    const bookings = this.bookings.of(trip.id);
    const today = this.desk.today();
    const held = bookings.filter(({ state }) => state === 'held').map((own): Warning => ({ id: `hold ${own.id}`, kind: 'hold', day: own.from.at.slice(0, 10), stop: this.of(trip.id).find(({ booking }) => booking === own.id)?.id ?? null, short: 'Not confirmed yet', text: `${own.title} is on hold${own.until ? ` until ${dayName(own.until)}` : ''}` }));
    return [...days.flatMap(({ warnings }) => warnings), ...bedWarnings(nightsWithoutBed(trip, bookings)), ...held].filter(({ day }) => day >= today).sort((a, b) => a.day.localeCompare(b.day));
  }
  ignore(warning: Warning): void {
    const key = `${this.trips.current()?.id} ${warning.id}`;
    this.ignored.update((all) => new Set([...all, key]));
    this.desk.undoable('This warning stays away', () => this.ignored.update((all) => new Set([...all].filter((own) => own !== key))));
  }
  /** The other days on which the place is open and that are spent in the same city. */
  betterDays(trip: Trip, stop: Stop): readonly string[] {
    const place = this.atlas.place(stop.place);
    if (!place || !trip.from || !trip.to) return [];
    return this.days().filter(({ day, slots }) => day !== stop.where && day >= this.desk.today() && hoursOn(place, day).length && slots.some((own) => own.place?.city === place.city)).map(({ day }) => day).sort((a, b) => Number(a < stop.where) - Number(b < stop.where));
  }

  /** Puts a place in the plan, at the end of a day or list or somewhere in it. */
  add(trip: Trip, where: string, place: Place, more: Partial<Stop> = {}, index?: number): Stop {
    const made: Stop = { id: this.desk.id('stop'), trip: trip.id, where, place: place.id, at: null, minutes: place.stay, means: null, note: '', by: this.desk.viewer(), votes: [], ...more };
    this.insert(made, index);
    return made;
  }
  /** Something of your own, without a place: lunch, a nap, a reminder. */
  addNote(trip: Trip, where: string, title: string): Stop {
    const made: Stop = { id: this.desk.id('stop'), trip: trip.id, where, place: null, title, at: null, minutes: 30, means: null, note: '', by: this.desk.viewer(), votes: [] };
    this.insert(made);
    return made;
  }
  private insert(stop: Stop, index = Infinity): void {
    this.stops.update((all) => {
      const rest = all.filter(({ id }) => id !== stop.id);
      const there = rest.filter((own) => own.trip === stop.trip && own.where === stop.where);
      const next = there[index];
      const at = next ? rest.indexOf(next) : there.length ? rest.indexOf(there.at(-1)!) + 1 : rest.length;
      return [...rest.slice(0, at), stop, ...rest.slice(at)];
    });
  }
  update(id: string, patch: Partial<Stop>): void {
    this.stops.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  /** Moves a stop, as the list says it was dragged. */
  move({ id, from, to, toIndex }: ItineraryMove): void {
    const stop = this.get(id);
    const trip = this.trips.get(stop?.trip);
    if (!stop || !trip || !this.trips.may('edit', trip)) return;
    const undo = keep(this.stops);
    // An agreed time of your own belongs to the day it was made for, unless it is only moved within it.
    this.insert({ ...stop, where: to, at: from !== to && !isDay(to) ? null : stop.at }, toIndex);
    if (from !== to) this.desk.undoable(`${this.titleOf(stop)} moved to ${this.whereWords(trip, to)}`, undo);
  }
  /** Past an end of a day with the keyboard: into the day before or after it. */
  step({ id, from, past }: ItineraryStep): void {
    const trip = this.trips.current();
    if (!trip) return;
    const all = [...trip.lists.map((own) => own.id), ...this.trips.days()];
    const to = all[all.indexOf(from) + (past === 'end' ? 1 : -1)];
    if (to) this.move({ id, from, to, fromIndex: 0, toIndex: past === 'end' ? 0 : (this.byWhere().get(to) ?? []).length });
  }
  moveTo(id: string, to: string): void {
    const stop = this.get(id);
    if (stop && stop.where !== to) this.move({ id, from: stop.where, to, fromIndex: 0, toIndex: this.stops().filter((own) => own.trip === stop.trip && own.where === to).length });
  }
  whereWords(trip: Trip, where: string): string {
    return isDay(where) ? dayName(where) : trip.lists.find(({ id }) => id === where)?.name ?? 'the list';
  }
  remove(id: string): void {
    const stop = this.get(id);
    const trip = this.trips.get(stop?.trip);
    if (!stop || !trip || !this.trips.may('edit', trip)) return;
    const undo = keep(this.stops, this.atlas.selected);
    this.stops.update((all) => all.filter((own) => own.id !== id));
    if (this.atlas.selected() === id) this.atlas.selected.set(null);
    this.desk.undoable(`${this.titleOf(stop)} is out of the plan`, undo);
  }

  /** What the shortest way through a day would be. */
  shortest(trip: Trip, day: string): Sorted {
    const spots = this.spotsOf(trip, day);
    const bed = (own: string): LngLat | null => this.atlas.place(this.bookings.bed(trip.id, own)?.from.place)?.at ?? null;
    return shortestOrder(day, spots, this.beginOf(trip, day), trip.means, { from: bed(addDays(day, -1)), to: bed(day) });
  }
  sort(trip: Trip, day: string): void {
    if (!this.trips.may('edit', trip)) return;
    const { ids, before, after } = this.shortest(trip, day);
    const now = this.spotsOf(trip, day).map(({ stop }) => stop.id);
    if (ids.join() === now.join()) return this.desk.say('This is the best order already');
    const undo = keep(this.stops);
    const sorted = ids.map((id) => this.get(id)!);
    this.stops.update((all) => { let at = 0; return all.map((own) => (ids.includes(own.id) ? sorted[at++] : own)); });
    const [minutes, metres] = [before.minutes - after.minutes, before.metres - after.metres];
    this.desk.undoable(minutes > 0 ? `${lasting(minutes)}${metres > 100 ? ` and ${distance(metres)}` : ''} less on the way` : 'Sorted, so that everything is open when you get there', undo);
  }

  /** How much too late you are on a day, in minutes, with its stops in this order. */
  lateness(trip: Trip, day: string, ids: readonly string[]): number {
    const spots = this.spotsOf(trip, day);
    return planDay(ids.flatMap((id) => spots.find(({ stop }) => stop.id === id) ?? []), this.beginOf(trip, day), trip.means).reduce((all, { late }) => all + late, 0);
  }
  /** Takes time from the longest stop before an agreed time, so that you are there when you have to be. */
  makeRoom(trip: Trip, stop: Stop): void {
    const slots = planDay(this.spotsOf(trip, stop.where), this.beginOf(trip, stop.where), trip.means);
    const at = slots.findIndex((own) => own.stop.id === stop.id);
    const late = slots[at]?.late ?? 0;
    const since = slots.slice(0, at).map(({ fixed }) => fixed !== null).lastIndexOf(true);
    const longest = slots.slice(Math.max(0, since), at).filter(({ booking }) => !booking).sort((a, b) => b.minutes - a.minutes)[0];
    if (!late || !longest || longest.minutes - late < 15) return this.desk.say('There is no time left to take. Move a stop to another day');
    const undo = keep(this.stops);
    const minutes = Math.floor((longest.minutes - late) / 5) * 5;
    this.update(longest.stop.id, { minutes });
    this.desk.undoable(`${lasting(minutes)} at ${longest.title}, instead of ${lasting(longest.minutes)}`, undo);
  }

  /** Empties a day into a list, to begin again. */
  clear(trip: Trip, day: string): void {
    const own = this.spotsOf(trip, day).filter(({ booking }) => !booking);
    if (!own.length || !this.trips.may('edit', trip)) return;
    const undo = keep(this.stops, this.trips.every);
    const list = trip.lists[0]?.id ?? this.trips.addList(trip, 'Maybe');
    const ids = own.map(({ stop }) => stop.id);
    this.stops.update((all) => [...all.filter(({ id }) => !ids.includes(id)), ...all.filter(({ id }) => ids.includes(id)).map((stop) => ({ ...stop, where: list, at: null }))]);
    this.desk.undoable(`${count(own.length, 'place')} back in ${this.whereWords(this.trips.get(trip.id)!, list)}`, undo);
  }
  removeList(trip: Trip, list: string): void {
    const undo = keep(this.stops, this.trips.every);
    const name = this.whereWords(trip, list);
    this.stops.update((all) => all.filter((own) => own.trip !== trip.id || own.where !== list));
    this.trips.update(trip.id, { lists: trip.lists.filter(({ id }) => id !== list) });
    this.desk.undoable(`${name} is gone`, undo);
  }

  vote(id: string): void {
    const [viewer, stop] = [this.desk.viewer(), this.get(id)];
    if (stop) this.update(id, { votes: stop.votes.includes(viewer) ? stop.votes.filter((own) => own !== viewer) : [...stop.votes, viewer] });
  }

  /** The stops that belong to a booking follow it: they come, move or go. */
  follow(booking: Booking): void {
    const drafts = stopsFor(booking);
    this.stops.update((all) => all.filter((own) => own.booking !== booking.id || drafts.some(({ part }) => part === own.part)));
    for (const draft of drafts) {
      const own = this.stops().find((stop) => stop.booking === booking.id && stop.part === draft.part);
      if (own && own.where === draft.where) this.update(own.id, { place: draft.place, at: draft.at });
      else this.insert({ id: own?.id ?? this.desk.id('stop'), trip: booking.trip, means: null, note: '', by: this.desk.viewer(), votes: [], ...own, ...draft }, this.placeFor(booking.trip, draft));
    }
  }
  /** Where on the day an agreed time belongs. */
  private placeFor(trip: string, { where, at }: Pick<Stop, 'where' | 'at'>): number | undefined {
    if (!at) return undefined;
    const slots = planDay(this.spotsOf(this.trips.get(trip)!, where), this.beginOf(this.trips.get(trip)!, where), 'transit');
    const next = slots.findIndex(({ start }) => start >= minutesOf(at));
    return next < 0 ? undefined : next;
  }
  removeBooking(booking: Booking): void {
    const trip = this.trips.get(booking.trip);
    if (!trip || !this.trips.may('edit', trip)) return;
    const undo = keep(this.stops, this.bookings.all);
    this.stops.update((all) => all.filter((own) => own.booking !== booking.id));
    this.bookings.all.update((all) => all.filter(({ id }) => id !== booking.id));
    this.desk.undoable(`${booking.title} is out of the trip`, undo);
  }
  nights(trip: Trip): number {
    return trip.from && trip.to ? daysBetween(trip.from, trip.to) : 0;
  }
}

/** What a booking puts on the days: one stop, or one at each end when it goes on past midnight. */
export function stopsFor(booking: Booking): readonly Pick<Stop, 'booking' | 'where' | 'place' | 'part' | 'at' | 'minutes'>[] {
  const { id, kind, from, to } = booking;
  const [first, last] = [from.at.slice(0, 10), to?.at.slice(0, 10)];
  const time = from.at.length > 10 ? from.at.slice(11, 16) : null;
  const begin = { booking: id, where: first, place: from.place, at: time };
  if (kind === 'hotel') return [{ ...begin, part: 'from', at: null, minutes: 30 }];
  if (kind === 'car') return [{ ...begin, part: 'from', minutes: 30 }];
  if (to && last !== first) return [{ ...begin, part: 'from', minutes: 0 }, { booking: id, where: last!, place: to.place, part: 'to', at: to.at.length > 10 ? to.at.slice(11, 16) : null, minutes: 45 }];
  return [{ ...begin, part: undefined, minutes: kind === 'table' ? 90 : 60 }];
}
