import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { type LngLat, haversineDistance, indexPath, pathStateAt, sliceFrom } from 'optimus-ext/geo';
import { Account } from './account';
import { DRIVERS, type Ride, type RideStop, carOf } from './data';
import { history } from './history';
import { type Price, euro, priceOf } from './money';
import { Notices } from './notice';
import { type Way, findWays, snapToStreet } from './router';

export type Phase = 'finding' | 'coming' | 'here' | 'driving' | 'done';
export interface Line {
  readonly id: number;
  readonly mine: boolean;
  readonly text: string;
  readonly at: number;
}
/** How long each part takes in the example, in milliseconds. Your server says when the next one begins. */
const LASTS: Readonly<Record<Phase, number>> = { finding: 3000, coming: 22_000, here: 9000, driving: 32_000, done: Infinity };
const NEXT: Readonly<Record<Phase, Phase>> = { finding: 'coming', coming: 'here', here: 'driving', driving: 'done', done: 'done' };
const TICK = 100;
const ANSWERS = ['Okay, see you soon.', 'I am almost there, the lights are red.', 'I will stop right in front of the door.', 'No problem!'];
/** Where drivers come from. */
const STARTS: readonly LngLat[] = [[4.8703, 52.3726], [4.9122, 52.3712], [4.8885, 52.3585], [4.8972, 52.3792]];

/** The ride that is on now, and all the others. Your server's messages go to `tick`, `lines` and `all`. */
@Injectable()
export class Rides {
  private readonly account = inject(Account);
  private readonly notices = inject(Notices);
  readonly all = signal<readonly Ride[]>(history());
  readonly live = signal<Ride | null>(null);
  readonly phase = signal<Phase>('finding');
  /** How far this part is: 0 to 1. */
  readonly part = signal(0);
  readonly lines = signal<readonly Line[]>([]);
  readonly unread = signal(0);
  readonly typing = signal(false);
  /** The ride whose page is open in Activity. */
  readonly openId = signal<string | null>(null);
  readonly planned = computed(() => this.all().filter((ride) => ride.state === 'planned').sort((a, b) => a.at - b.at));
  readonly past = computed(() => this.all().filter((ride) => ride.state !== 'planned').sort((a, b) => b.at - a.at));

  /** How the driver gets to you. */
  readonly approach = computed<Way | null>(() => {
    const from = this.live()?.stops[0].position;
    if (!from) return null;
    const start = [...STARTS].sort((a, b) => Math.abs(haversineDistance(a, from) - 1300) - Math.abs(haversineDistance(b, from) - 1300))[0];
    return findWays([start, from], 'car', {}, 1)[0] ?? null;
  });
  private readonly line = computed(() => {
    const path = this.phase() === 'coming' || this.phase() === 'here' ? this.approach()?.path : this.live()?.way.path;
    return path ? indexPath(path) : null;
  });
  /** Where the car is and which way it goes. */
  readonly carAt = computed(() => {
    const line = this.line();
    if (!line || this.phase() === 'finding' || this.phase() === 'done') return null;
    return pathStateAt(line, this.phase() === 'here' ? 1 : this.part()) ?? null;
  });
  /** Minutes until the driver is with you, or until you are there. */
  readonly minutes = computed(() => {
    const ride = this.live();
    if (!ride) return 0;
    const whole = this.phase() === 'driving' ? ride.way.seconds / 60 : carOf(ride.car).wait;
    return Math.max(1, Math.ceil(whole * (1 - (this.phase() === 'here' ? 0 : this.part()))));
  });
  /** Free until the driver is halfway to you. */
  readonly cancelFee = computed(() => (this.phase() === 'here' ? 6 : this.phase() === 'coming' && this.part() > 0.5 ? 4.5 : 0));
  private readonly timer = signal<ReturnType<typeof setInterval> | undefined>(undefined);
  private readonly later = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    effect(() => {
      const on = !!this.live() && this.phase() !== 'done';
      clearInterval(untracked(this.timer));
      if (on) this.timer.set(setInterval(() => untracked(() => this.tick(TICK)), TICK));
    });
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.timer());
      this.later.forEach(clearTimeout);
    });
  }

  begin(ride: Ride): void {
    this.lines.set([]);
    this.unread.set(0);
    this.part.set(0);
    this.phase.set('finding');
    this.live.set({ ...ride, state: 'live', at: Date.now() });
  }

  /** Moves the ride on by some milliseconds. */
  tick(milliseconds: number): void {
    const phase = this.phase();
    if (!this.live() || phase === 'done') return;
    const part = this.part() + milliseconds / LASTS[phase];
    if (part < 1) return this.part.set(part);
    this.part.set(0);
    this.phase.set(NEXT[phase]);
    if (phase === 'finding') this.found();
    if (phase === 'coming') this.hear(`I am here, in the ${this.live()!.driver!.car.toLowerCase()}.`);
    if (phase === 'driving') this.finish();
  }

  private found(): void {
    const ride = this.live()!;
    const own = DRIVERS[Math.abs(Math.round(ride.at / 1000)) % DRIVERS.length];
    this.live.set({ ...ride, driver: own });
    if (ride.note) this.wait(1500, () => this.hear('Thanks for the note, I will look for you there.'));
  }

  private finish(): void {
    const ride: Ride = { ...this.live()!, state: 'done', at: Date.now() };
    this.live.set(ride);
    this.all.update((all) => [ride, ...all]);
    if (ride.pay === 'Balance') this.account.balance.update((left) => Math.max(0, left - ride.price.total));
  }

  // Talking to the driver.
  send(text: string): void {
    if (!text.trim()) return;
    this.lines.update((lines) => [...lines, { id: lines.length, mine: true, text: text.trim(), at: Date.now() }]);
    this.wait(700, () => this.typing.set(true));
    this.wait(2200, () => this.hear(ANSWERS[this.lines().length % ANSWERS.length]));
  }

  private hear(text: string): void {
    this.typing.set(false);
    this.lines.update((lines) => [...lines, { id: lines.length, mine: false, text, at: Date.now() }]);
    this.unread.update((count) => count + 1);
  }

  private wait(milliseconds: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.later.delete(timer);
      if (this.live()) run();
    }, milliseconds);
    this.later.add(timer);
  }

  // Changing plans.
  /** What the ride costs with other stops from where the car is now. */
  proposal(stops: readonly RideStop[]): { readonly way: Way; readonly price: Price } | null {
    const ride = this.live();
    const ends = stops.flatMap((stop) => (stop.position ? [stop.position] : []));
    if (!ride || ends.length !== stops.length || ends.length < 2) return null;
    const way = findWays(ends, 'car', {}, 1)[0];
    return way ? { way, price: priceOf(carOf(ride.car), way, { stops: stops.length - 2 }) } : null;
  }

  change(stops: readonly RideStop[]): void {
    const [ride, next] = [this.live(), this.proposal(stops)];
    if (!ride || !next) return;
    const [phase, part, at] = [this.phase(), this.part(), this.carAt()?.position];
    // On the way already: go on from where the car is.
    const way = phase === 'driving' && at ? (findWays([at, ...stops.slice(1).map((stop) => stop.position!)], 'car', {}, 1)[0] ?? next.way) : next.way;
    this.live.set({ ...ride, stops: stops.map((stop) => ({ ...stop, position: stop.position! })), way, price: next.price });
    if (phase === 'driving') this.part.set(0);
    this.notices.say(`Changed. It is now ${euro(next.price.total)}`, () => {
      this.live.update((now) => now && { ...now, stops: ride.stops, way: ride.way, price: ride.price });
      this.part.set(part);
    });
  }

  cancel(reason: string): void {
    const ride = this.live();
    if (!ride) return;
    const fee = this.cancelFee();
    this.all.update((all) => [{ ...ride, state: 'cancelled', note: reason, price: { lines: fee ? [{ label: 'The driver was on the way', amount: fee }] : [], total: fee } }, ...all]);
    this.live.set(null);
    this.notices.say(fee ? `Cancelled. You pay ${euro(fee)}` : 'Cancelled, without costs');
  }

  /** Puts the finished ride away, with what you thought of it. */
  close(stars = 0, tip = 0, thanks: readonly string[] = []): void {
    const ride = this.live();
    if (!ride) return;
    this.live.set(null);
    if (stars || tip) this.patch(ride.id, { stars, tip, thanks });
    if (stars) this.notices.say(tip ? `Thank you. ${ride.driver?.name} gets the tip` : 'Thank you');
  }

  // The others.
  patch(id: string, change: Partial<Ride>): void {
    this.all.update((all) => all.map((ride) => (ride.id === id ? { ...ride, ...change } : ride)));
  }

  plan(ride: Ride): void {
    this.all.update((all) => [...all, { ...ride, state: 'planned' }]);
  }

  drop(id: string): void {
    const before = this.all();
    this.all.set(before.filter((ride) => ride.id !== id));
    this.openId.set(null);
    this.notices.say('Reservation cancelled', () => this.all.set(before));
  }

  /** What is left of the way, for the map. */
  readonly rest = computed(() => {
    if (this.phase() === 'here') return this.live()?.way.path ?? null;
    const line = this.line();
    return line && this.carAt() ? sliceFrom(line, this.part()) : null;
  });
  readonly door = computed(() => (this.live() ? snapToStreet(this.live()!.stops[0].position, 'car').point : null));
}
