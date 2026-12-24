import { type LngLat, indexPath, pathStateAt } from 'optimus-ext/geo';
import { SPOTS, type Spot, type Vehicle } from './data';
import { type Way, findWays } from './router';

/** One trip of a vehicle. Times are minutes after midnight. */
export interface Trip {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly start: number;
  readonly end: number;
  readonly path: readonly LngLat[];
  readonly metres: number;
  /** Km/h. */
  readonly top: number;
  /** Litres or kWh. */
  readonly used: number;
}
export interface Stop {
  readonly at: string;
  readonly start: number;
  readonly end: number;
  readonly position: LngLat;
}

/** `08:05` for 485 minutes after midnight. */
export const clock = (minutes: number): string => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
/** `45 min`, `2 h 05`. */
export const span = (minutes: number): string => (minutes < 60 ? `${Math.round(minutes)} min` : `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, '0')}`);
/** `2026-03-09`, in local time. */
export const dayKey = (at: Date): string => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
export const dateOf = (key: string): Date => new Date(`${key}T12:00`);
export const daysBack = (days: number): string => {
  const at = new Date();
  at.setDate(at.getDate() - days);
  return dayKey(at);
};
export const minuteNow = (): number => new Date().getHours() * 60 + new Date().getMinutes();

const seedOf = (text: string): number => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
/** The same numbers every time for the same seed, 0 to 1. */
function dice(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}
const WAYS = new Map<string, Way>();
export function wayOf(from: Spot, to: Spot): Way {
  const key = `${from.id} ${to.id}`;
  if (!WAYS.has(key)) WAYS.set(key, findWays([from.position, to.position], 'car', {}, 1)[0]);
  return WAYS.get(key)!;
}

const DAYS = new Map<string, readonly Trip[]>();
/** What a vehicle drove on a day: some rounds from the depot and back. Your server's trips go here. */
export function tripsOf(vehicle: Pick<Vehicle, 'id' | 'kind' | 'uses' | 'state'>, day: string): readonly Trip[] {
  const id = `${vehicle.id} ${day}`;
  if (!DAYS.has(id)) DAYS.set(id, makeDay(vehicle, day));
  return DAYS.get(id)!;
}
function makeDay(vehicle: Pick<Vehicle, 'id' | 'kind' | 'uses' | 'state'>, day: string): readonly Trip[] {
  const roll = dice(seedOf(`${vehicle.id}${day}`));
  const today = day === dayKey(new Date());
  const weekend = dateOf(day).getDay() % 6 === 0;
  if (day > dayKey(new Date()) || (!today && roll() < (weekend ? 0.7 : 0.06))) return [];
  const now = minuteNow();
  // Whoever looks early in the day still has something to see.
  let minute = today ? Math.max(3, Math.min(430, now - 260)) + Math.round(roll() * 20) : 420 + Math.round(roll() * 80);
  const slow = vehicle.kind === 'bike';
  const rounds = weekend ? 3 : 4 + Math.floor(roll() * (slow ? 3 : 6));
  const trips: Trip[] = [];
  let here = SPOTS[0];
  for (let index = 0; index < rounds; index++) {
    const goals = SPOTS.filter((spot) => spot !== here && spot !== SPOTS[0]);
    const goal = index === rounds - 1 || index % 4 === 3 ? (here === SPOTS[0] ? goals[0] : SPOTS[0]) : goals[Math.floor(roll() * goals.length)];
    const way = wayOf(here, goal);
    const took = Math.max(3, Math.round((way.seconds / 60) * (1.1 + roll() * 0.7) * (slow ? 1.8 : 1)));
    if (today && minute + took > now - (vehicle.state === 'offline' ? 190 : 0)) break;
    trips.push({ id: `${day}-${index}`, from: here.name, to: goal.name, start: minute, end: minute + took, path: way.path, metres: way.metres, top: slow ? Math.round(19 + roll() * 6) : Math.round((vehicle.kind === 'truck' ? 34 : 38) + roll() * 22), used: Math.round((way.metres / 100_000) * vehicle.uses * (0.9 + roll() * 0.35) * 100) / 100 });
    minute += took + 6 + Math.round(roll() * 38) + (index === 3 ? 30 : 0);
    here = goal;
  }
  return trips;
}

/** Where it stood between the trips. */
export function stopsOf(trips: readonly Trip[]): readonly Stop[] {
  return trips.slice(1).map((trip, index) => ({ at: trip.from, start: trips[index].end, end: trip.start, position: trip.path[0] }));
}

/** Km/h over a trip, from standing still to standing still, with the traffic lights in it. */
export function speedAt(trip: Pick<Trip, 'top' | 'metres'>, part: number): number {
  if (part <= 0 || part >= 1) return 0;
  const ends = Math.min(1, part * 14, (1 - part) * 14);
  const wave = 0.68 + 0.3 * Math.sin(part * (trip.metres / 160)) + 0.14 * Math.sin(part * 71);
  return Math.max(0, Math.min(trip.top, Math.round(trip.top * ends * wave)));
}

/** Where a vehicle was at a minute of the day: on a trip, or where the last one ended. */
export function placeAt(trips: readonly Trip[], minute: number): { readonly trip: Trip; readonly position: LngLat; readonly bearing: number; readonly part: number; readonly driving: boolean; readonly speed: number } | null {
  const trip = trips.filter((own) => own.start <= minute).at(-1) ?? trips[0];
  if (!trip) return null;
  const part = Math.min(1, Math.max(0, (minute - trip.start) / (trip.end - trip.start)));
  const state = pathStateAt(indexPath(trip.path), part);
  return { trip, part, position: state?.position ?? trip.path[0], bearing: state?.bearing ?? 0, driving: part > 0 && part < 1, speed: speedAt(trip, part) };
}
