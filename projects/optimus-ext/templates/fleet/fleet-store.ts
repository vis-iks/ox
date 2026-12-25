import { DestroyRef, Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { type LngLat, type MapInset, type PathIndex, boxOf, indexPath, pathStateAt } from 'optimus-ext/geo';
import type { OxMap } from 'optimus-ext/map';
import type { FollowState } from 'optimus-ext/map-follow';
import type { OxMapShell } from 'optimus-ext/map-shell';
import { DRIVERS, type Driver, SPOTS, type Status, VEHICLES, type Vehicle } from './data';
import { speedAt, wayOf } from './history';
import { Notices } from './notice';
import { snapToStreet } from './router';

/** How a vehicle is at this moment. */
export interface Live {
  readonly id: string;
  readonly status: Status;
  readonly position: LngLat;
  readonly bearing: number;
  readonly speed: number;
  readonly limit: number;
  readonly level: number;
  /** Minutes since it was heard. */
  readonly heard: number;
}
export interface LiveShare {
  readonly id: string;
  readonly vehicle: string;
  readonly until: number;
}
export type Order = 'name' | 'status' | 'speed' | 'level' | 'heard';
export interface Command {
  readonly id: number;
  readonly vehicle: string;
  readonly text: string;
  readonly at: number;
  readonly state: 'sent' | 'done';
}
const RANK: Readonly<Record<Status, number>> = { driving: 0, idling: 1, parked: 2, offline: 3 };
const seed = (id: string): number => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);

/** The vehicles, their drivers and how they are now. Your server's positions go where `lives` is made. */
@Injectable()
export class Fleet {
  private readonly notices = inject(Notices);
  readonly map = signal<OxMap | null>(null);
  readonly shell = signal<OxMapShell | null>(null);
  readonly panel = signal<string | null>('live');

  readonly vehicles = signal<readonly Vehicle[]>(VEHICLES);
  readonly drivers = signal<readonly Driver[]>(DRIVERS);
  readonly groups = computed(() => [...new Set(this.vehicles().map((it) => it.group))]);
  readonly selected = signal<string | null>(null);
  readonly vehicle = computed(() => this.vehicles().find((it) => it.id === this.selected()) ?? null);
  /** Whether the map moves along with the open vehicle. */
  readonly following = linkedSignal<string | null, FollowState>({ source: this.selected, computation: () => 'off' });
  /** The vehicle in the form: `new` for one that is added. */
  readonly editing = signal<string | null>(null);
  readonly sharing = signal<string | null>(null);

  // The list.
  readonly search = signal('');
  readonly status = signal<Status | 'all'>('all');
  readonly order = signal<Order>('status');
  readonly closed = signal<ReadonlySet<string>>(new Set());
  readonly found = computed(() => {
    const [words, status, order, lives] = [this.search().trim().toLowerCase(), this.status(), this.order(), this.lives()];
    const fits = this.vehicles().filter((it) => (status === 'all' || (lives.get(it.id)?.status === 'idling' ? 'parked' : lives.get(it.id)?.status) === status) && `${it.name} ${it.plate} ${this.driverOf(it)?.name ?? ''} ${it.group}`.toLowerCase().includes(words));
    const live = (it: Vehicle): Live => lives.get(it.id)!;
    const by: Readonly<Record<Order, (a: Vehicle, b: Vehicle) => number>> = { name: () => 0, status: (a, b) => RANK[live(a).status] - RANK[live(b).status], speed: (a, b) => live(b).speed - live(a).speed, level: (a, b) => live(a).level - live(b).level, heard: (a, b) => live(b).heard - live(a).heard };
    return [...fits].sort((a, b) => by[order](a, b) || a.name.localeCompare(b.name, 'en', { numeric: true }));
  });

  // Now.
  /** Seconds since the page opened. */
  readonly clock = signal(0);
  /** Vehicles whose engine was stopped from here. */
  readonly halted = signal<ReadonlySet<string>>(new Set());
  private readonly tours = new Map<string, PathIndex>();
  readonly lives = computed<ReadonlyMap<string, Live>>(() => new Map(this.vehicles().map((it) => [it.id, this.liveOf(it)])));

  readonly shares = signal<readonly LiveShare[]>([]);
  readonly commands = signal<readonly Command[]>([]);

  constructor() {
    const timer = setInterval(() => this.clock.update((seconds) => seconds + 1), 1000);
    const later = this.later;
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      clearTimeout(this.framing());
      later.forEach(clearTimeout);
    });
  }
  private readonly framing = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  private readonly later = new Set<ReturnType<typeof setTimeout>>();

  /** In the example a vehicle on the road drives around past some places; one that stands is at one of them. */
  private liveOf(it: Vehicle): Live {
    const own = seed(it.id);
    const spots = [0, 1, 2, 3].map((index) => SPOTS[(own + index * 5) % SPOTS.length]).filter((spot, index, all) => all.indexOf(spot) === index);
    const status: Status = this.halted().has(it.id) ? 'parked' : it.state;
    const level = Math.max(3, it.level - (status === 'driving' ? this.clock() / 400 : 0));
    if (it.state !== 'driving') {
      // Not all in the same parking space.
      const [lng, lat] = spots[0].position;
      const { street, point } = snapToStreet([lng + ((own % 9) - 4) * 0.0004, lat + ((own % 7) - 3) * 0.0003], 'car');
      return { id: it.id, status, position: point, bearing: 0, speed: 0, limit: street.kind === 1 ? 50 : 30, level, heard: it.heard };
    }
    let tour = this.tours.get(it.id);
    if (!tour) this.tours.set(it.id, (tour = indexPath(spots.flatMap((spot, index) => wayOf(spot, spots[(index + 1) % spots.length]).path))));
    const part = ((this.clock() * 7.5) / tour.total + (own % 97) / 97) % 1;
    const state = pathStateAt(tour, part)!;
    const { street } = snapToStreet(state.position, 'car');
    const speed = this.halted().has(it.id) ? 0 : speedAt({ top: it.kind === 'bike' ? 24 : 52, metres: tour.total }, part);
    return { id: it.id, status: this.halted().has(it.id) ? 'parked' : speed ? 'driving' : 'idling', position: state.position, bearing: state.bearing, speed, limit: street.kind === 1 ? 50 : 30, level, heard: 0 };
  }

  driverOf(it: Vehicle): Driver | null {
    return this.drivers().find((own) => own.id === it.driver) ?? null;
  }

  nameOf(id: string): string {
    return this.vehicles().find((it) => it.id === id)?.name ?? 'A vehicle that is gone';
  }

  pick(id: string): void {
    this.selected.set(id);
    this.panel.set('live');
    this.shell()?.folded.set(false);
    const live = this.lives().get(id);
    if (live) this.fly(live.position, 15);
  }

  back(): void {
    this.shell()?.returnFocus();
    this.selected.set(null);
  }

  // The map.
  private clear(): MapInset {
    const inset = this.shell()?.coverInset(56) ?? { left: 56, right: 56, top: 56, bottom: 56 };
    // The buttons of the map stand on the right.
    return { ...inset, right: inset.right + 24 };
  }

  fly(position: LngLat, zoom: number): void {
    this.map()?.controller.frameCamera({ center: position, zoom }, { inset: this.clear() });
  }

  frame(path: readonly LngLat[]): void {
    const box = boxOf(path);
    clearTimeout(this.framing());
    // After the panel and the bar for playing back took their place: they cover a part of the map.
    if (box) this.framing.set(setTimeout(() => this.map()?.controller.frameCamera({ center: path[0], zoom: 14, bounds: box }, { inset: this.clear(), maxZoom: 16 }), 60));
  }

  // Vehicles and drivers.
  save(vehicle: Vehicle): void {
    const before = this.vehicles();
    const known = before.some((it) => it.id === vehicle.id);
    this.vehicles.set(known ? before.map((it) => (it.id === vehicle.id ? vehicle : it)) : [...before, vehicle]);
    this.editing.set(null);
    this.notices.say(known ? `${vehicle.name} changed` : `${vehicle.name} added`, () => this.vehicles.set(before));
    if (!known) this.pick(vehicle.id);
  }

  remove(id: string): void {
    const before = this.vehicles();
    this.vehicles.set(before.filter((it) => it.id !== id));
    this.selected.set(null);
    this.notices.say(`${before.find((it) => it.id === id)?.name} removed`, () => this.vehicles.set(before));
  }

  assign(vehicle: string, driver: string | null): void {
    const before = this.vehicles();
    // Somebody drives one vehicle at a time.
    this.vehicles.set(before.map((it) => (it.id === vehicle ? { ...it, driver } : driver && it.driver === driver ? { ...it, driver: null } : it)));
    const name = this.drivers().find((own) => own.id === driver)?.name;
    this.notices.say(name ? `${name} drives ${this.nameOf(vehicle)}` : `Nobody drives ${this.nameOf(vehicle)} now`, () => this.vehicles.set(before));
  }

  saveDriver(driver: Driver): void {
    this.drivers.update((all) => (all.some((own) => own.id === driver.id) ? all.map((own) => (own.id === driver.id ? driver : own)) : [...all, driver]));
    this.notices.say(`${driver.name} saved`);
  }

  removeDriver(id: string): void {
    const [drivers, vehicles] = [this.drivers(), this.vehicles()];
    this.drivers.set(drivers.filter((own) => own.id !== id));
    this.vehicles.set(vehicles.map((it) => (it.driver === id ? { ...it, driver: null } : it)));
    this.notices.say(`${drivers.find((own) => own.id === id)?.name} removed`, () => {
      this.drivers.set(drivers);
      this.vehicles.set(vehicles);
    });
  }

  // Asking something of a vehicle.
  send(vehicle: string, what: 'locate' | 'stop' | 'start' | 'lock'): void {
    const id = Date.now();
    const text = { locate: 'Send your position', stop: 'Stop the engine', start: 'Allow the engine again', lock: 'Lock the doors' }[what];
    this.commands.update((all) => [{ id, vehicle, text, at: id, state: 'sent' as const }, ...all].slice(0, 20));
    const timer = setTimeout(() => {
      this.later.delete(timer);
      this.commands.update((all) => all.map((own) => (own.id === id ? { ...own, state: 'done' } : own)));
      if (what === 'stop' || what === 'start') this.halted.update((all) => new Set(what === 'stop' ? [...all, vehicle] : [...all].filter((own) => own !== vehicle)));
      if (what === 'locate') this.vehicles.update((all) => all.map((it) => (it.id === vehicle ? { ...it, heard: 0 } : it)));
      this.notices.say(`${this.nameOf(vehicle)}: ${{ locate: 'position received', stop: 'the engine is off', start: 'the engine can start again', lock: 'the doors are locked' }[what]}`);
    }, 1600);
    this.later.add(timer);
  }

  /** A link that shows where a vehicle is until it runs out. */
  share(vehicle: string, hours: number): void {
    const share = { id: Math.abs(Date.now() * 7919).toString(36).slice(-9), vehicle, until: Date.now() + hours * 3_600_000 };
    this.shares.update((all) => [share, ...all]);
  }

  unshare(id: string): void {
    const before = this.shares();
    this.shares.set(before.filter((own) => own.id !== id));
    this.notices.say('The link does not work any more', () => this.shares.set(before));
  }
}

/** The street and a number for a point on the map. */
export function addressAt(at: LngLat): string {
  return `${snapToStreet(at).street.name} ${1 + (Math.round(Math.abs(at[0] * 1e4 + at[1] * 1e4)) % 180)}`;
}
