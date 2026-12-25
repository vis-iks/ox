import type { LngLat } from 'optimus-ext/geo';
import type { Booking, Means, Place, Stop, Way } from './model';
import { meansFor, wayBetween } from './routes';
import { minutesOf } from './words';

/** A stop with what it is about looked up: the place, the booking, and where you come in and go out. */
export interface Spot {
  readonly stop: Stop;
  readonly title: string;
  readonly place: Place | null;
  readonly booking: Booking | null;
  /** Where you have to be, and where it leaves you: a train takes you somewhere else. */
  readonly enter: LngLat | null;
  readonly exit: LngLat | null;
  /** An agreed time, in minutes after midnight. */
  readonly fixed: number | null;
  /** How long before that you have to be there. */
  readonly early: number;
  readonly minutes: number;
}
/** A stop with its times on the day; all in minutes after midnight. */
export interface Slot extends Spot {
  /** When you get there. */
  readonly arrive: number;
  readonly start: number;
  readonly end: number;
  /** How long you wait for the agreed time, and how much too late you are. */
  readonly wait: number;
  readonly late: number;
  /** The way to the next stop that is somewhere. */
  readonly way: Way | null;
}

/** The times of a day: one stop after the other, with the ways between them, and agreed times where they are. */
export function planDay(spots: readonly Spot[], begin: string, trip: 'transit' | 'car'): readonly Slot[] {
  let now = minutesOf(begin);
  return spots.map((spot, index) => {
    const arrive = now;
    // The first stop of the day is on time by itself: you leave when you have to.
    const ready = index ? arrive + spot.early : 0;
    const start = spot.fixed ?? arrive;
    const end = start + spot.minutes;
    const next = spots.slice(index + 1).find(({ enter }) => enter);
    const way = spot.exit && next?.enter && spots[index + 1] === next ? wayBetween(spot.exit, next.enter, spot.stop.means ?? meansFor(spot.exit, next.enter, trip)) : null;
    now = end + (way?.minutes ?? 0);
    return { ...spot, arrive: index ? arrive : start - spot.early, start, end, wait: spot.fixed === null || !index ? 0 : Math.max(0, spot.fixed - ready), late: spot.fixed === null ? 0 : Math.max(0, ready - spot.fixed), way };
  });
}

/** What a day comes to: how far, how long on the way, and when it is over. */
export function dayTotals(slots: readonly Slot[]): { readonly metres: number; readonly walked: number; readonly minutes: number; readonly end: number | null } {
  const ways = slots.flatMap(({ way }) => way ?? []);
  return {
    metres: ways.reduce((all, { metres }) => all + metres, 0),
    walked: ways.reduce((all, { means, metres }) => all + (means === 'walk' ? metres : 0), 0),
    minutes: ways.reduce((all, { minutes }) => all + minutes, 0),
    end: slots.length ? Math.max(...slots.map(({ end }) => end)) : null,
  };
}

/** Where you are in a day: at a stop, between two, or done. */
export interface Moment {
  readonly current: Slot | null;
  readonly next: Slot | null;
  /** When to leave for the next one, and how to get there. */
  readonly leave: number | null;
  readonly way: Way | null;
}
export function momentOf(slots: readonly Slot[], minute: number): Moment {
  const at = slots.findIndex(({ start }) => start > minute);
  const next = slots[at] ?? null;
  const last = slots[(at < 0 ? slots.length : at) - 1] ?? null;
  const way = next ? last?.way ?? null : null;
  return { current: last && last.end > minute ? last : null, next, leave: next ? next.start - next.early - Math.ceil(way?.minutes ?? 0) : null, way };
}

export const MEANS: readonly Means[] = ['walk', 'transit', 'bike', 'car'];
