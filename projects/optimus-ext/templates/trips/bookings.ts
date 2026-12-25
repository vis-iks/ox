import { Injectable, computed, inject, signal } from '@angular/core';
import type { BookingCardData } from 'optimus-ext/booking-card';
import { Atlas } from './atlas';
import { BOOKINGS } from './data';
import { Desk } from './desk';
import type { Booking } from './model';
import { Trips } from './trips';
import { count, daysBetween, lasting, shortDay } from './words';

/** What you booked: flights, trains, rooms, cars, tables and tickets. */
@Injectable()
export class Bookings {
  private readonly atlas = inject(Atlas);
  private readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  readonly all = signal<readonly Booking[]>(BOOKINGS);
  readonly current = computed(() => this.of(this.desk.place().trip ?? ''));

  of(trip: string): readonly Booking[] {
    return this.all().filter((own) => own.trip === trip).sort((a, b) => a.from.at.localeCompare(b.from.at));
  }
  get(id: string | null | undefined): Booking | null {
    return (id && this.all().find((own) => own.id === id)) || null;
  }
  /** What has to be confirmed or answered. */
  readonly open = computed(() => this.current().filter(({ state }) => state === 'held' || state === 'waiting'));
  /** Where you sleep on a night. */
  bed(trip: string, day: string): Booking | null {
    return this.of(trip).find(({ kind, state, from, to }) => kind === 'hotel' && state !== 'cancelled' && !!to && from.at.slice(0, 10) <= day && to.at.slice(0, 10) > day) ?? null;
  }
  /** The name of a place that a booking begins or ends at. */
  placeName(own: string): string {
    return this.atlas.place(own)?.name ?? own;
  }

  /** A booking as the card shows it. */
  card(own: Booking, price?: string): BookingCardData {
    const nights = own.to ? daysBetween(own.from.at, own.to.at) : 0;
    const minutes = own.to ? own.takes ?? (Date.parse(own.to.at) - Date.parse(own.from.at)) / 60_000 : 0;
    const same = own.kind === 'hotel' || (!!own.to && own.from.place === own.to.place);
    const end = ({ at, place, code, detail }: Booking['from'], second: boolean) => ({ at, place: same ? undefined : this.placeName(place), code, detail: second && same ? detail : detail });
    return {
      kind: own.kind, title: own.title, by: own.by, state: own.state, code: own.code || undefined, facts: own.facts, files: own.files, price,
      from: end(own.from, false), to: own.to ? end(own.to, true) : null,
      duration: !own.to ? undefined : own.kind === 'hotel' ? count(nights, 'night') : own.kind === 'car' ? count(nights + 1, 'day') : lasting(minutes),
      notice: own.state === 'held' && own.until ? `Confirm before ${shortDay(own.until)}, or it goes to somebody else` : own.state === 'waiting' ? 'Not confirmed yet' : undefined,
    };
  }

  save(draft: Omit<Booking, 'id'> & { readonly id?: string }): Booking {
    const made: Booking = { ...draft, id: draft.id ?? this.desk.id('booking') };
    this.all.update((all) => (all.some(({ id }) => id === made.id) ? all.map((own) => (own.id === made.id ? made : own)) : [...all, made]));
    return made;
  }
  confirm(own: Booking): void {
    if (!this.trips.mayEdit()) return;
    const { state, until } = own;
    this.save({ ...own, state: 'booked', until: undefined });
    this.desk.undoable(`${own.title} is confirmed`, () => this.save({ ...this.get(own.id)!, state, until }));
  }
}
