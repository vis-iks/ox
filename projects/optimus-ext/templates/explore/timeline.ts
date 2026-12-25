import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { type LngLat, pathLength } from 'optimus-ext/geo';
import { HOME, SPOTS, WORK } from './data';
import { Notices } from './notice';
import { type Travel, findWays } from './router';

export type Mode = 'walk' | 'bike' | 'tram' | 'car' | 'train';
export type Period = 'day' | 'week' | 'month';
/** A place you were, and how you came there. */
export interface Visit {
  readonly id: string;
  /** The place, when it is one of the known ones. */
  readonly spot: string | null;
  readonly name: string;
  readonly position: LngLat;
  readonly city: string;
  /** Minutes after midnight. */
  readonly from: number;
  readonly to: number;
  readonly mode: Mode;
}
export interface Move {
  readonly id: string;
  readonly mode: Mode;
  readonly path: readonly LngLat[];
  readonly metres: number;
  readonly minutes: number;
}

export const MOVES: Readonly<Record<Mode, { readonly text: string; readonly icon: string; readonly color: string; readonly travel: Travel | null }>> = {
  walk: { text: 'Walking', icon: 'foot', color: 'var(--p-sky-500)', travel: 'foot' },
  bike: { text: 'Cycling', icon: 'bike', color: 'var(--p-green-500)', travel: 'bike' },
  tram: { text: 'Tram', icon: 'transit', color: 'var(--p-amber-500)', travel: 'transit' },
  car: { text: 'Driving', icon: 'car', color: 'var(--p-violet-500)', travel: 'car' },
  train: { text: 'Train', icon: 'transit', color: 'var(--p-pink-500)', travel: null },
};

/** `2026-03-09`, in local time. */
export const dayKey = (at: Date): string => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
export const dateOf = (key: string): Date => new Date(`${key}T12:00`);
export const shiftDay = (key: string, days: number): string => {
  const at = dateOf(key);
  at.setDate(at.getDate() + days);
  return dayKey(at);
};

type Plan = readonly (readonly [place: string, from: number, to: number, mode?: Mode])[];
/** The days a week is made of. The numbers are hours. */
const WORKDAYS: readonly Plan[] = [
  [['home', 0, 8.2], ['work', 8.6, 12.4, 'bike'], ['pers', 12.5, 13.1, 'walk'], ['work', 13.2, 17.3, 'walk'], ['buurt', 17.6, 17.9, 'bike'], ['home', 18.2, 24, 'bike']],
  [['home', 0, 8], ['kade', 8.2, 8.7, 'bike'], ['work', 9, 17.5, 'bike'], ['home', 17.9, 24, 'bike']],
  [['home', 0, 8.3], ['work', 8.8, 17, 'tram'], ['markt', 18, 20.4, 'walk'], ['home', 20.9, 24, 'tram']],
  [['home', 0, 7.2], ['vondel', 7.4, 8.1, 'walk'], ['home', 8.4, 9, 'walk'], ['work', 9.4, 17.8, 'bike'], ['home', 18.2, 24, 'bike']],
  [['home', 0, 8.2], ['work', 8.6, 16.8, 'bike'], ['fiets', 17.2, 17.5, 'bike'], ['noord', 18.1, 19.4, 'bike'], ['home', 19.7, 24, 'bike']],
];
const DAYS_OFF: readonly Plan[] = [
  [['home', 0, 10.1], ['brand', 10.3, 11, 'walk'], ['rijks', 11.5, 14.6, 'bike'], ['vondel', 14.9, 16.2, 'walk'], ['home', 16.6, 24, 'bike']],
  [['home', 0, 9.4], ['Utrecht', 10.6, 16.3, 'train'], ['home', 17.5, 24, 'train']],
  [['home', 0, 11], ['wester', 11.3, 13.5, 'bike'], ['kaas', 13.8, 14.1, 'bike'], ['home', 14.5, 19.5, 'bike'], ['nacht', 20.1, 23, 'tram'], ['home', 23.4, 24, 'car']],
  [['home', 0, 10], ['Haarlem', 10.8, 17.2, 'train'], ['home', 18, 24, 'train']],
  [['home', 0, 12], ['boek', 12.4, 13.1, 'walk'], ['hoek', 13.4, 14.3, 'walk'], ['home', 14.8, 24, 'tram']],
];
const ELSEWHERE: Readonly<Record<string, LngLat>> = { Utrecht: [5.1105, 52.0894], Haarlem: [4.6381, 52.3874] };
const RAILS: Readonly<Record<string, readonly LngLat[]>> = {
  Utrecht: [[4.9003, 52.3791], [4.9308, 52.3611], [4.9471, 52.312], [4.9615, 52.2785], [5.0031, 52.1712], [5.0683, 52.1052], [5.1105, 52.0894]],
  Haarlem: [[4.9003, 52.3791], [4.8712, 52.389], [4.8378, 52.3888], [4.7801, 52.3849], [4.6997, 52.3837], [4.6381, 52.3874]],
};

function placeOf(id: string): Pick<Visit, 'spot' | 'name' | 'position' | 'city'> {
  if (id === 'home') return { spot: null, name: 'Home', position: HOME, city: 'Amsterdam' };
  if (id === 'work') return { spot: null, name: 'Work', position: WORK, city: 'Amsterdam' };
  if (ELSEWHERE[id]) return { spot: null, name: `${id} city centre`, position: ELSEWHERE[id], city: id };
  const spot = SPOTS.find((own) => own.id === id)!;
  return { spot: id, name: spot.title, position: spot.position, city: 'Amsterdam' };
}
/** Metres in a minute. */
const PACE: Readonly<Record<Mode, number>> = { walk: 80, bike: 270, tram: 240, car: 330, train: 1100 };
/** Six weeks of days, up to this moment. A day now and then has nothing: the phone was off. */
function history(): Readonly<Record<string, readonly Visit[]>> {
  const now = new Date();
  const minute = now.getHours() * 60 + now.getMinutes();
  const days: Record<string, readonly Visit[]> = {};
  for (let back = 0; back < 44; back++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    if (back % 13 === 9) continue;
    const plan = at.getDay() % 6 ? WORKDAYS[(at.getDay() + Math.floor(back / 7)) % WORKDAYS.length] : DAYS_OFF[(at.getDay() + Math.floor(back / 7) * 2) % DAYS_OFF.length];
    const visits = plan.map(([place, from, to, mode], index): Visit => ({ id: `${dayKey(at)}-${index}`, ...placeOf(place), from: Math.round(from * 60) + ((back * 7 + index * 3) % 9), to: Math.min(1440, Math.round(to * 60) + ((back * 5 + index) % 7)), mode: mode ?? 'walk' }));
    for (let index = 1; index < visits.length; index++) {
      const before = visits[index - 1];
      let visit = visits[index];
      if (visit.mode === 'walk' && pathLength(pathOf(before, visit)) > 1800) visit = { ...visit, mode: 'bike' };
      const from = before.to + 2 + Math.round(pathLength(pathOf(before, visit)) / PACE[visit.mode]);
      visits[index] = { ...visit, from, to: Math.max(from + 10, visit.to) };
    }
    days[dayKey(at)] = back ? visits : visits.filter((visit) => visit.from < minute).map((visit) => ({ ...visit, to: Math.min(visit.to, minute) }));
  }
  return days;
}

const WAYS = new Map<string, readonly LngLat[]>();
/** The way between two visits. */
function pathOf(from: Visit, to: Visit): readonly LngLat[] {
  const key = `${from.position.join()} ${to.position.join()} ${to.mode}`;
  let path = WAYS.get(key);
  if (!path) {
    const rail = RAILS[to.city] ?? RAILS[from.city];
    const travel = MOVES[to.mode].travel;
    path = !travel && rail ? [from.position, ...(RAILS[to.city] ? rail : [...rail].reverse()), to.position] : (findWays([from.position, to.position], travel ?? 'car', {}, 1)[0]?.path ?? [from.position, to.position]);
    WAYS.set(key, path);
  }
  return path;
}
export const movesOf = (visits: readonly Visit[]): readonly Move[] =>
  visits.slice(1).map((visit, index) => {
    const path = pathOf(visits[index], visit);
    return { id: `to-${visit.id}`, mode: visit.mode, path, metres: pathLength(path), minutes: Math.max(1, visit.from - visits[index].to) };
  });

/** A visit put between the others: what it overlaps gets shorter, what it covers goes away. */
export function fitIn(visits: readonly Visit[], own: Visit): readonly Visit[] {
  const others = visits.flatMap((visit): readonly Visit[] => {
    if (visit.to <= own.from || visit.from >= own.to) return [visit];
    if (visit.from >= own.from && visit.to <= own.to) return [];
    const parts = [{ ...visit, to: own.from }, { ...visit, id: `${visit.id}b`, from: own.to }];
    return visit.from < own.from && visit.to > own.to ? parts : visit.from < own.from ? [parts[0]] : [{ ...parts[1], id: visit.id }];
  });
  return [...others, own].sort((a, b) => a.from - b.from);
}

/** Where you were: days with visits, and what they add up to. */
@Injectable()
export class Timeline {
  private readonly notices = inject(Notices);
  readonly days = signal(history());
  readonly today = dayKey(new Date());
  readonly day = signal(this.today);
  readonly period = signal<Period>('day');
  /** The visit that is being changed; `new` for one that is added. */
  readonly editing = linkedSignal<string, string | null>({ source: this.day, computation: () => null });
  readonly lit = signal<string | null>(null);
  readonly visits = computed(() => this.days()[this.day()] ?? []);
  readonly moves = computed(() => movesOf(this.visits()));
  readonly range = computed(() => this.rangeOf(this.period(), this.day()));
  /** The days of the week or month that is shown, the newest first. */
  readonly shown = computed(() => {
    const [from, until] = this.range();
    return Object.keys(this.days()).filter((day) => day >= from && day <= until).sort().reverse();
  });
  readonly totals = computed(() => {
    const visits = this.shown().map((day) => this.days()[day]);
    const moves = visits.flatMap(movesOf);
    const modes = (Object.keys(MOVES) as Mode[]).map((mode) => {
      const own = moves.filter((move) => move.mode === mode);
      return { mode, metres: own.reduce((sum, move) => sum + move.metres, 0), minutes: own.reduce((sum, move) => sum + move.minutes, 0), count: own.length };
    }).filter((own) => own.count).sort((a, b) => b.metres - a.metres);
    const places = new Map<string, { readonly visit: Visit; readonly count: number; readonly minutes: number }>();
    for (const visit of visits.flat()) {
      if (visit.name === 'Home') continue;
      const own = places.get(visit.name);
      places.set(visit.name, { visit, count: (own?.count ?? 0) + 1, minutes: (own?.minutes ?? 0) + visit.to - visit.from });
    }
    const cities = [...new Set(visits.flat().map((visit) => visit.city))];
    return { modes, metres: modes.reduce((sum, own) => sum + own.metres, 0), places: [...places.values()].sort((a, b) => b.count - a.count || b.minutes - a.minutes), cities };
  });
  private readonly made = signal(0);

  rangeOf(period: Period, day: string): readonly [string, string] {
    if (period === 'day') return [day, day];
    const at = dateOf(day);
    if (period === 'month') return [`${day.slice(0, 7)}-01`, dayKey(new Date(at.getFullYear(), at.getMonth() + 1, 0))];
    const monday = shiftDay(day, -((at.getDay() + 6) % 7));
    return [monday, shiftDay(monday, 6)];
  }

  /** A period back or on. */
  step(by: number): void {
    const at = dateOf(this.day());
    const next = this.period() === 'month' ? dayKey(new Date(at.getFullYear(), at.getMonth() + by, 1)) : shiftDay(this.day(), by * (this.period() === 'week' ? 7 : 1));
    this.day.set(next > this.today ? this.today : next);
  }

  /** Changes a visit or adds one, in the order of the clock. The ways between are found again. */
  save(visit: Omit<Visit, 'id'> & { readonly id?: string }): string {
    const before = this.days();
    const day = this.day();
    const own: Visit = { ...visit, id: visit.id ?? `own-${this.next()}` };
    this.days.update((days) => ({ ...days, [day]: fitIn((days[day] ?? []).filter((one) => one.id !== own.id), own) }));
    this.editing.set(null);
    this.notices.say(visit.id ? 'Visit changed' : 'Visit added', () => this.days.set(before));
    return own.id;
  }

  remove(id: string): void {
    const before = this.days();
    const day = this.day();
    const name = before[day].find((visit) => visit.id === id)?.name;
    this.editing.set(null);
    this.days.update((days) => ({ ...days, [day]: days[day].filter((visit) => visit.id !== id) }));
    this.notices.say(`${name} is out of this day`, () => this.days.set(before));
  }

  removeDay(): void {
    const before = this.days();
    const day = this.day();
    this.days.update(({ [day]: _, ...rest }) => rest);
    this.notices.say('This day is empty now', () => this.days.set(before));
  }

  private next(): number {
    const own = this.made();
    this.made.set(own + 1);
    return own;
  }
}
