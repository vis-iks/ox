import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { type LngLat, indexPath, pathStateAt } from 'optimus-ext/geo';
import type { DirectionsRequest, DirectionsRoute, DirectionsState, DirectionsStop, TravelModeOption } from 'optimus-ext/map-directions';
import type { MapRouteItem } from 'optimus-ext/map-route';
import { clock } from './hours';
import { Places } from './places';
import { type Travel, type Turn, type Way, findWays, turnsOf } from './router';

/** An answer with everything the map and the steps need. */
export interface Answer {
  readonly id: string;
  readonly way: Way;
  readonly turns: readonly Turn[];
  readonly summary: string;
  readonly seconds: number;
}
export const MODES: readonly { readonly id: Travel; readonly label: string }[] = [{ id: 'car', label: 'By car' }, { id: 'transit', label: 'By tram or bus' }, { id: 'bike', label: 'By bike' }, { id: 'foot', label: 'On foot' }];

/** `12 min`, `1 h 05`. */
export const timeText = (seconds: number): string => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
};
/** How much longer it takes by car at an hour of the day. */
const trafficAt = (at: Date): number => ([7, 8, 16, 17].includes(at.getHours()) && at.getDay() % 6 ? 1.5 : at.getHours() < 6 ? 0.85 : 1.1);

const LINES = ['Tram 2', 'Tram 13', 'Bus 22', 'Tram 7', 'Tram 19'];
/** A way by tram: a walk to the stop, the ride, and a walk to the end. */
function byTram(way: Way, goal: string, index: number, leaves: Date): Answer {
  const line = LINES[(way.via.length + index) % LINES.length];
  const walk = Math.min(260, way.metres / 5);
  const [first, last] = [way.legs[0], way.legs.at(-1)!];
  const wait = 120 + index * 150;
  const ride = (way.metres - 2 * walk) / 5.2;
  const stops = Math.max(2, Math.round((way.metres - 2 * walk) / 420));
  const along = indexPath(way.path);
  const [on, off] = [walk / way.metres, 1 - walk / way.metres].map((part) => pathStateAt(along, part)!.position);
  const at = new Date(leaves.getTime() + (walk / 1.3 + wait) * 1000);
  const turns: Turn[] = [
    { text: `Walk to the stop at ${first.street}`, icon: 'pi pi-user', metres: walk, seconds: walk / 1.3, position: way.path[0], path: first.path },
    { text: `${line} at ${clock(at.getHours() * 60 + at.getMinutes())}, ${stops} stops`, icon: 'pi pi-directions', metres: way.metres - 2 * walk, seconds: ride, position: on, path: way.path },
    { text: `Get off at ${last.street} and walk`, icon: 'pi pi-user', metres: walk, seconds: walk / 1.3, position: off, path: last.path },
    { text: `You are at ${goal}`, icon: 'pi pi-map-marker', metres: 0, seconds: 0, position: way.path.at(-1)!, path: [] },
  ];
  return { id: `transit-${index}`, way, turns, summary: `${line}, leaves ${clock(at.getHours() * 60 + at.getMinutes())}`, seconds: (2 * walk) / 1.3 + wait + ride };
}

/** Getting somewhere: the stops, the answers, and following one of them. */
@Injectable()
export class Trip {
  private readonly places = inject(Places);
  readonly stops = signal<readonly DirectionsStop[]>([{ id: 'from', name: 'Home', position: this.places.home().position }, { id: 'to', name: '', position: null }]);
  readonly mode = signal<string>('bike');
  readonly departAt = signal<string | null>(null);
  readonly arriveBy = signal(false);
  /** Stay off main roads, stay out of tunnels. */
  readonly quiet = signal(false);
  readonly noTunnels = signal(false);
  readonly state = signal<DirectionsState>('idle');
  readonly answers = signal<readonly Answer[]>([]);
  readonly chosen = signal<string | null>(null);
  /** How long each way of travelling takes, in seconds. */
  readonly times = signal<Partial<Record<Travel, number>>>({});
  readonly answer = computed(() => this.answers().find((own) => own.id === this.chosen()) ?? this.answers()[0] ?? null);
  /** The step that is lit on the map. */
  readonly step = signal<number | null>(null);
  readonly modes = computed<readonly TravelModeOption[]>(() => MODES.map(({ id, label }) => ({ id, label, note: this.times()[id] ? timeText(this.times()[id]!) : undefined })));
  readonly routes = computed<readonly DirectionsRoute[]>(() => {
    const fastest = Math.min(...this.answers().map((own) => own.seconds));
    return this.answers().map((own) => ({
      id: own.id, distance: own.way.metres, duration: own.seconds, summary: own.summary, tag: this.answers().length > 1 && own.seconds === fastest ? 'Fastest' : undefined,
      steps: own.turns.map((turn, index) => ({ id: String(index), instruction: turn.text, icon: turn.icon, distance: turn.metres || undefined, position: turn.position })),
    }));
  });
  readonly lines = computed<readonly MapRouteItem[]>(() => (this.state() === 'ready' ? this.answers().map((own) => ({ id: own.id, path: own.way.path, label: timeText(own.seconds) })) : []));
  /** When you get there, in words. */
  readonly arrival = computed(() => {
    const answer = this.answer();
    if (!answer) return '';
    const given = this.departAt() ? new Date(this.departAt()!) : this.places.now();
    const other = new Date(given.getTime() + (this.arriveBy() ? -1 : 1) * answer.seconds * 1000);
    const [leave, arrive] = this.arriveBy() ? [other, given] : [given, other];
    const time = (at: Date): string => clock(at.getHours() * 60 + at.getMinutes());
    return `Leave at ${time(leave)}, there at ${time(arrive)}`;
  });

  // Following a way: how far you are, from 0 to 1.
  readonly following = signal(false);
  readonly moving = signal(false);
  readonly along = signal(0);
  readonly index = computed(() => indexPath(this.answer()?.way.path ?? []));
  readonly here = computed(() => pathStateAt(this.index(), this.along()));
  /** The turn that comes next, and the metres until it. */
  readonly next = computed(() => {
    const turns = this.answer()?.turns ?? [];
    const gone = this.along() * this.index().total;
    let start = 0;
    for (const [index, turn] of turns.entries()) {
      if (start + turn.metres > gone || index === turns.length - 1) return { index: Math.min(index + 1, turns.length - 1), turn: turns[Math.min(index + 1, turns.length - 1)], metres: Math.max(0, start + turn.metres - gone) };
      start += turn.metres;
    }
    return null;
  });
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  private readonly ticker = signal<ReturnType<typeof setInterval> | undefined>(undefined);
  private readonly asked = signal<DirectionsRequest | undefined>(undefined);
  private readonly made = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer());
      clearInterval(this.ticker());
    });
  }

  /** The way to a place, from where the trip starts now. */
  to(name: string, position: LngLat): void {
    this.stops.update((stops) => [stops[0]?.position ? stops[0] : { id: 'from', name: 'Home', position: this.places.home().position }, { id: `s${this.count()}`, name, position }]);
    this.open();
  }

  from(name: string, position: LngLat): void {
    this.stops.update((stops) => [{ id: `s${this.count()}`, name, position }, stops.at(-1)?.position && stops.length > 1 ? stops.at(-1)! : { id: 'to', name: '', position: null }]);
    this.open();
  }

  /** One more stop, before the end. */
  via(name: string, position: LngLat): void {
    this.stops.update((stops) => {
      const stop = { id: `s${this.count()}`, name, position };
      const empty = stops.findIndex((own) => !own.position);
      return empty >= 0 ? stops.map((own, index) => (index === empty ? stop : own)) : [...stops.slice(0, -1), stop, ...stops.slice(-1)];
    });
    this.open();
  }

  private open(): void {
    this.places.panel.set('directions');
    this.places.shell()?.folded.set(false);
  }

  /** Answers the panel. A real route service needs a moment too. */
  ask(request: DirectionsRequest): void {
    clearTimeout(this.timer());
    this.asked.set(request);
    this.state.set('loading');
    this.step.set(null);
    this.stop();
    this.timer.set(setTimeout(() => {
      const stops = request.stops.flatMap((stop): LngLat[] => (stop.position ? [stop.position] : []));
      const goal = request.stops.at(-1)?.name || 'your destination';
      const leaves = request.departAt ? new Date(request.departAt) : new Date();
      const wishes = { quiet: this.quiet(), noTunnels: this.noTunnels(), traffic: trafficAt(leaves) };
      const answers = (mode: Travel, most: number): readonly Answer[] =>
        findWays(stops, mode, wishes, most).map((way, index) => (mode === 'transit' ? byTram(way, goal, index, leaves) : { id: `${mode}-${index}`, way, turns: turnsOf(way, goal), summary: `via ${way.via}`, seconds: way.seconds }));
      const mode = request.mode as Travel;
      const found = answers(mode, 3);
      this.answers.set(found);
      this.chosen.set(found[0]?.id ?? null);
      this.times.set(Object.fromEntries(MODES.map(({ id }) => [id, (id === mode ? found : answers(id, 1))[0]?.seconds])) as Partial<Record<Travel, number>>);
      this.state.set(found.length ? 'ready' : 'empty');
      if (found.length) this.places.frame(found.flatMap((own) => own.way.path));
    }, 450));
  }

  /** A wish changed: ask the same again. */
  again(): void {
    const asked = this.asked();
    if (asked && this.state() !== 'idle') this.ask(asked);
  }

  start(): void {
    if (!this.answer()) return;
    this.along.set(0);
    this.following.set(true);
    // On a phone the map is what you need now.
    if (this.places.shell()?.isPhone()) this.places.shell()?.folded.set(true);
    this.move(true);
  }

  /** Goes on, or stands still. In the example a trip takes about a minute; your position goes into `along`. */
  move(on: boolean): void {
    clearInterval(this.ticker());
    this.moving.set(on);
    if (!on) return;
    this.ticker.set(setInterval(() => {
      this.along.update((along) => Math.min(1, along + 1 / 500));
      if (this.along() === 1) this.move(false);
    }, 100));
  }

  /** Jumps to the start of a step. */
  jump(index: number): void {
    const turns = this.answer()?.turns ?? [];
    const total = turns.reduce((sum, turn) => sum + turn.metres, 0) || 1;
    this.along.set(Math.min(1, Math.max(0, turns.slice(0, index).reduce((sum, turn) => sum + turn.metres, 0) / total)));
  }

  stop(): void {
    this.move(false);
    this.following.set(false);
  }

  private count(): number {
    const own = this.made();
    this.made.set(own + 1);
    return own;
  }
}
