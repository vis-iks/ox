import { DestroyRef, Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { type LngLat, type MapInset, boxOf } from 'optimus-ext/geo';
import type { OxMap } from 'optimus-ext/map';
import type { OxMapShell } from 'optimus-ext/map-shell';
import { Account } from './account';
import { CARS, COURIERS, type Car, HERE, type Parcel, type Place, type Ride, type RideStop, type ServiceId } from './data';
import { type Promo, busyAt, priceOf } from './money';
import { Notices } from './notice';
import { type Way, findWays } from './router';
import { Rides } from './rides';

export type Step = 'home' | 'where' | 'options';
const NO_PARCEL: Parcel = { what: '', size: 'small', name: '', phone: '', inPerson: true };
const fromHere = (): readonly RideStop[] => [{ id: 'from', name: HERE.name, position: HERE.position }, { id: 'to', name: '', position: null }];

/** The ride you are about to order: where, when, who, which car and how you pay. */
@Injectable()
export class Booking {
  private readonly account = inject(Account);
  private readonly notices = inject(Notices);
  private readonly rides = inject(Rides);
  readonly map = signal<OxMap | null>(null);
  readonly shell = signal<OxMapShell | null>(null);
  readonly panel = signal<string | null>('ride');
  readonly paying = signal(false);

  readonly service = signal<ServiceId>('ride');
  readonly step = signal<Step>('home');
  readonly stops = signal<readonly RideStop[]>(fromHere());
  /** The stop that is being put on the map. */
  readonly aiming = signal<string | null>(null);
  /** `2026-03-09T18:30`, or `null` for now. */
  readonly when = signal<string | null>(null);
  readonly who = signal<string | null>(null);
  readonly note = signal('');
  readonly hours = signal(2);
  readonly parcel = signal<Parcel>(NO_PARCEL);
  readonly promo = linkedSignal<Promo | null>(() => this.account.promos().at(-1) ?? null);
  readonly ordering = signal(false);
  private readonly timers: { order?: ReturnType<typeof setTimeout>; map?: ReturnType<typeof setTimeout> } = {};

  constructor() {
    inject(DestroyRef).onDestroy(() => Object.values(this.timers).forEach(clearTimeout));
  }

  readonly at = computed(() => (this.when() ? new Date(this.when()!) : new Date()));
  readonly busy = computed(() => busyAt(this.at()));
  readonly complete = computed(() => {
    const stops = this.service() === 'hourly' ? this.stops().slice(0, 1) : this.stops();
    return stops.every((stop) => stop.position);
  });
  readonly way = computed<Way | null>(() => {
    const ends = this.stops().flatMap((stop) => (stop.position ? [stop.position] : []));
    if (this.service() === 'hourly') return ends.length ? { path: [ends[0]], metres: 0, seconds: 0, legs: [], via: '' } : null;
    return ends.length === this.stops().length ? (findWays(ends, 'car', { traffic: this.busy() > 1 ? 1.25 : 1 }, 1)[0] ?? null) : null;
  });
  readonly cars = computed<readonly Car[]>(() => (this.service() === 'package' ? COURIERS : CARS));
  readonly quotes = computed(() => {
    const way = this.way();
    if (!way) return [];
    const extras = { busy: this.busy(), stops: this.stops().length - 2, reserved: this.service() === 'reserve', hours: this.service() === 'hourly' ? this.hours() : 0, promo: this.promo() };
    return this.cars().map((car) => {
      const start = this.at().getTime() + (this.when() ? 0 : car.wait * 60_000);
      return { car, price: priceOf(car, way, extras), before: this.promo() ? priceOf(car, way, { ...extras, promo: null }).total : null, there: new Date(start + way.seconds * 1000) };
    });
  });
  private readonly carId = signal('basic');
  readonly quote = computed(() => this.quotes().find((own) => own.car.id === this.carId()) ?? this.quotes()[0] ?? null);
  readonly parcelReady = computed(() => this.service() !== 'package' || (!!this.parcel().what.trim() && !!this.parcel().name.trim() && this.parcel().phone.replace(/\D/g, '').length > 8));

  pick(car: string): void {
    this.carId.set(car);
  }

  // Where.
  begin(service: ServiceId, to?: Pick<Place, 'name' | 'position'>): void {
    this.service.set(service);
    this.panel.set('ride');
    if (service === 'reserve' && !this.when()) this.when.set(localTime(new Date(Date.now() + 24 * 3_600_000)));
    if (service !== 'reserve') this.when.set(null);
    this.step.set('where');
    if (to) this.put(this.stops().at(-1)!.id, to);
  }

  /** Gives a stop its place; with all of them there, the cars come. */
  put(id: string, place: Pick<Place, 'name' | 'position'>, go = true): void {
    this.stops.update((stops) => stops.map((stop) => (stop.id === id ? { ...stop, name: place.name, position: place.position } : stop)));
    this.aiming.set(null);
    this.account.remember(place.name);
    if (go && this.complete()) this.next();
  }

  next(): void {
    if (!this.complete()) return;
    this.step.set('options');
    this.show();
  }

  back(): void {
    if (this.aiming()) return this.aiming.set(null);
    this.step.set(this.step() === 'options' ? 'where' : 'home');
  }

  reset(): void {
    this.stops.set(fromHere());
    this.step.set('home');
    this.service.set('ride');
    this.when.set(null);
    this.who.set(null);
    this.note.set('');
    this.parcel.set(NO_PARCEL);
  }

  // Ordering.
  order(): void {
    const [quote, way] = [this.quote(), this.way()];
    if (!quote || !way || !this.parcelReady()) return;
    const hourly = this.service() === 'hourly';
    const stops = this.stops().flatMap((stop) => (stop.position ? [{ id: stop.id, name: stop.name, position: stop.position }] : []));
    const ride: Ride = {
      id: `ride-${Date.now()}`, service: this.service(), state: 'live', at: this.at().getTime(), stops, way: hourly ? (findWays([stops[0].position, HOURLY_END], 'car', {}, 1)[0] ?? way) : way, car: quote.car.id, price: quote.price, pay: this.account.pay().name,
      driver: null, code: String(1000 + (Date.now() % 9000)), who: this.who(), note: this.note().trim(), hours: hourly ? this.hours() : 0, parcel: this.service() === 'package' ? this.parcel() : null, stars: 0, tip: 0, thanks: [], lost: null,
    };
    if (this.promo()) this.account.promos.update((all) => all.filter((own) => own !== this.promo()));
    if (this.when()) {
      this.rides.plan(ride);
      this.reset();
      this.panel.set('activity');
      this.notices.say('Reserved. You can cancel until an hour before');
      return;
    }
    this.ordering.set(true);
    this.timers.order = setTimeout(() => {
      this.ordering.set(false);
      this.rides.begin(ride);
      this.reset();
    }, 500);
  }

  /** The same ride once more, or the way back. */
  repeat(ride: Ride, back = false): void {
    this.reset();
    this.service.set(ride.service === 'reserve' ? 'ride' : ride.service);
    this.stops.set((back ? [...ride.stops].reverse() : ride.stops).map((stop, index) => ({ ...stop, id: index ? (index === ride.stops.length - 1 ? 'to' : `via-${index}`) : 'from' })));
    this.pick(ride.car);
    if (ride.parcel) this.parcel.set(ride.parcel);
    this.panel.set('ride');
    this.next();
  }

  // The map.
  clear(): MapInset {
    return this.shell()?.coverInset(56) ?? { left: 56, right: 56, top: 56, bottom: 56 };
  }

  show(path: readonly LngLat[] = this.way()?.path ?? []): void {
    const box = boxOf(path);
    // After the panel took its new height: on a phone it covers a part of the map.
    clearTimeout(this.timers.map);
    if (box) this.timers.map = setTimeout(() => this.map()?.controller.frameCamera({ center: path[0], zoom: 14, bounds: path.length > 1 ? box : undefined }, { inset: this.clear(), maxZoom: 16 }), 260);
  }
}

/** In the example, where a car by the hour goes. */
const HOURLY_END: LngLat = [4.9172, 52.3618];
/** `2026-03-09T18:30` in local time, on a quarter of an hour. */
export function localTime(at: Date): string {
  const own = new Date(Math.ceil(at.getTime() / 900_000) * 900_000);
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${own.getFullYear()}-${two(own.getMonth() + 1)}-${two(own.getDate())}T${two(own.getHours())}:${two(own.getMinutes())}`;
}
