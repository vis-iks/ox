import { Injectable, inject } from '@angular/core';
import { Atlas } from './atlas';
import { Bookings } from './bookings';
import { Costs } from './costs';
import { Desk, keep } from './desk';
import { GUIDES } from './data-guides';
import type { Trip } from './model';
import { Journal } from './journal';
import { Plan } from './plan';
import { Talk } from './talk';
import { Things } from './things';
import { Trips, shifted } from './trips';
import { addDays, count, daysBetween, isDay } from './words';

/** What touches a whole trip: other days, a copy, a trip out of a guide, and throwing one away. */
@Injectable()
export class Whole {
  private readonly atlas = inject(Atlas);
  private readonly bookings = inject(Bookings);
  private readonly costs = inject(Costs);
  private readonly desk = inject(Desk);
  private readonly journal = inject(Journal);
  private readonly plan = inject(Plan);
  private readonly talk = inject(Talk);
  private readonly things = inject(Things);
  private readonly trips = inject(Trips);

  /**
   * Gives a trip other days. The plan moves along; what was booked stays on its own day. Places on days that are
   * gone go to the first list.
   */
  setDays(trip: Trip, from: string, to: string): void {
    const undo = keep(this.trips.every, this.plan.stops);
    const by = trip.from ? daysBetween(trip.from, from) : 0;
    const list = trip.lists[0]?.id ?? this.trips.addList(trip, 'Maybe');
    let homeless = 0;
    this.trips.update(trip.id, { from, to, names: shifted(trip.names, by), begins: shifted(trip.begins, by) });
    this.plan.stops.update((all) =>
      all.map((own) => {
        if (own.trip !== trip.id || !isDay(own.where) || own.booking) return own;
        const day = addDays(own.where, by);
        if (day >= from && day <= to) return { ...own, where: day };
        homeless++;
        return { ...own, where: list, at: null };
      }),
    );
    this.desk.undoable(homeless ? `The plan moved along. ${count(homeless, 'place')} without a day ${homeless === 1 ? 'is' : 'are'} in ${this.plan.whereWords(this.trips.get(trip.id)!, list)}` : trip.from ? 'The plan moved along' : 'The trip has days now', undo);
  }

  /** A trip with the days of a guide, if there is one. Without days of its own everything goes to the first list. */
  begin(draft: Parameters<Trips['add']>[0], guide?: string): Trip {
    const made = this.trips.add(draft);
    if (guide) this.useGuide(made, guide);
    return made;
  }
  /** Puts a guide, or one part of it, in the plan: from this day on, a day for each part, or all of it in a list. */
  useGuide(trip: Trip, guide: string, start = trip.from ?? trip.lists[0]?.id ?? '', only?: number): number {
    const own = GUIDES.find(({ id }) => id === guide);
    if (!own || !this.trips.may('edit', trip)) return 0;
    const has = new Set(this.plan.of(trip.id).map(({ place }) => place));
    let added = 0;
    own.parts.filter((_, at) => only === undefined || at === only).forEach((part, at) => {
      const day = isDay(start) ? addDays(start, at) : start;
      const where = isDay(day) && trip.to && day > trip.to ? trip.lists[0]?.id ?? start : day;
      for (const { place, why } of part.places) {
        const found = this.atlas.place(place);
        if (!found || has.has(place)) continue;
        has.add(place);
        this.plan.add(trip, where, found, { note: why });
        added++;
      }
      if (isDay(where) && !this.trips.get(trip.id)!.names[where]) this.trips.nameDay(this.trips.get(trip.id)!, where, part.name);
    });
    return added;
  }

  /** The same trip again, for yourself: the places and notes, without bookings, costs and what others said. */
  copy(trip: Trip, name: string, from: string | null, list: boolean): Trip {
    const id = this.desk.id('trip');
    const by = trip.from && from ? daysBetween(trip.from, from) : 0;
    const lists = trip.lists.length ? trip.lists : [{ id: 'maybe', name: 'Maybe' }];
    const made: Trip = {
      ...trip, id, name, lists, members: [{ person: this.desk.viewer(), right: 'owner' }], open: false, budget: 0,
      from, to: from && trip.from && trip.to ? addDays(from, daysBetween(trip.from, trip.to)) : from, names: from ? shifted(trip.names, by) : {}, begins: from ? shifted(trip.begins, by) : {},
    };
    this.trips.every.update((all) => [...all, made]);
    const stops = this.plan.of(trip.id).filter((own) => { const kind = this.bookings.get(own.booking)?.kind; return kind !== 'plane' && kind !== 'hotel' && kind !== 'car' && kind !== 'train'; });
    this.plan.stops.update((all) => [...all, ...stops.map((own) => ({ ...own, id: this.desk.id('stop'), trip: id, booking: undefined, part: undefined, at: null, votes: [], by: this.desk.viewer(), where: !isDay(own.where) ? own.where : from ? addDays(own.where, by) : lists[0].id }))]);
    if (list) this.things.all.update((all) => [...all, ...all.filter((own) => own.trip === trip.id && own.list === 'pack' && (own.who === null || own.who === this.desk.viewer())).map((own) => ({ ...own, id: this.desk.id('thing'), trip: id, done: false }))]);
    return made;
  }

  /** Throws a trip away, with everything in it. */
  remove(trip: Trip): void {
    if (!this.trips.may('owner', trip)) return;
    const undo = keep(this.trips.every, this.plan.stops, this.bookings.all, this.costs.all, this.costs.payments, this.things.all, this.talk.all, this.journal.all, this.desk.place);
    const stops = new Set(this.plan.of(trip.id).map(({ id }) => id));
    this.desk.home();
    this.trips.every.update((all) => all.filter(({ id }) => id !== trip.id));
    for (const own of [this.plan.stops, this.bookings.all, this.costs.all, this.costs.payments, this.things.all, this.journal.all]) own.update((all: readonly { readonly trip: string }[]) => all.filter((one) => one.trip !== trip.id) as never);
    this.talk.all.update((all) => all.filter(({ stop }) => !stops.has(stop)));
    this.desk.undoable(`${trip.name} is gone`, undo);
  }
}
