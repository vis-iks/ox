import type { LngLat } from 'optimus-ext/geo';

/** One point of a trip: where (`null` until chosen) and what to call it (empty: its coordinates). */
export interface DirectionsStop {
  readonly id: string;
  readonly name: string;
  readonly position: LngLat | null;
}

/** A way of travelling. */
export interface TravelModeOption {
  readonly id: string;
  /** Already translated; the default modes use the translation. */
  readonly label?: string;
  /** An icon class. Without one, `car`, `bike`, `foot` and `transit` have a drawing of their own; another mode shows its label. */
  readonly icon?: string;
  /** A few words under the icon: how long it takes this way (`12 min`). */
  readonly note?: string;
}

/** The modes offered when none are given. */
export const DEFAULT_TRAVEL_MODES: readonly TravelModeOption[] = [
  { id: 'car' },
  { id: 'bike' },
  { id: 'foot' },
  { id: 'transit' },
];

/** One instruction of a route. */
export interface DirectionsStep {
  readonly id: string;
  /** Already translated: "Turn left onto Damrak". */
  readonly instruction: string;
  /** Metres this step goes on for. */
  readonly distance?: number;
  /** Seconds. */
  readonly duration?: number;
  /** An icon class (`pi pi-arrow-left`). */
  readonly icon?: string;
  /** Where it happens; the map flies there when a step is picked. */
  readonly position?: LngLat;
}

/** One way to get there. */
export interface DirectionsRoute {
  readonly id: string;
  /** Seconds. */
  readonly duration: number;
  /** Metres. */
  readonly distance: number;
  /** "via A10": what sets it apart. */
  readonly summary?: string;
  /** "Fastest": a short tag. */
  readonly tag?: string;
  readonly steps?: readonly DirectionsStep[];
}

/** Where an answer stands. */
export type DirectionsState = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

/** What a route should be computed for: what `onRequest` carries. */
export interface DirectionsRequest {
  /** The stops with a position, in order. */
  readonly stops: readonly DirectionsStop[];
  readonly mode: string;
  /** Local time, `2026-11-07T14:30`; `null` is now. */
  readonly departAt: string | null;
  /** `departAt` is the time to be there. */
  readonly arriveBy: boolean;
}

/** The most points a trip may have. */
export const MAX_DIRECTIONS_STOPS = 25;

/** A trip with at least its two ends: empty slots are added. */
export function ensureEnds(stops: readonly DirectionsStop[], id: () => string): readonly DirectionsStop[] {
  const out = [...stops];
  while (out.length < 2) out.push({ id: id(), name: '', position: null });
  return out;
}

/** The trip with a new empty stop before the destination. */
export function addStop(stops: readonly DirectionsStop[], id: string, max = MAX_DIRECTIONS_STOPS): readonly DirectionsStop[] {
  if (stops.length >= max) return stops;
  return [...stops.slice(0, -1), { id, name: '', position: null }, ...stops.slice(-1)];
}

/** The trip without the stop at `index`; the two ends stay (they are emptied instead). */
export function removeStop(stops: readonly DirectionsStop[], index: number): readonly DirectionsStop[] {
  if (index < 0 || index >= stops.length) return stops;
  if (stops.length <= 2) return stops.map((stop, at) => (at === index ? { ...stop, name: '', position: null } : stop));
  return stops.filter((_, at) => at !== index);
}

/** The trip with the stop at `from` moved to `to` (a step of one is "up" or "down"); out of range changes nothing. */
export function moveStop(stops: readonly DirectionsStop[], from: number, to: number): readonly DirectionsStop[] {
  if (from === to || from < 0 || to < 0 || from >= stops.length || to >= stops.length) return stops;
  const out = [...stops];
  const [moved] = out.splice(from, 1);
  out.splice(to, 0, moved);
  return out;
}

/** The trip turned around: the first becomes the last. */
export function swapEnds(stops: readonly DirectionsStop[]): readonly DirectionsStop[] {
  return [...stops].reverse();
}

/** The stop at `index` replaced. */
export function setStop(stops: readonly DirectionsStop[], index: number, stop: Partial<Omit<DirectionsStop, 'id'>>): readonly DirectionsStop[] {
  return stops.map((each, at) => (at === index ? { ...each, ...stop } : each));
}

/** Whether there is something to ask: both ends are chosen. */
export function canRequest(stops: readonly DirectionsStop[]): boolean {
  return stops.length >= 2 && !!stops[0].position && !!stops[stops.length - 1].position;
}

/** The request for a trip, or `null` while it is not complete. Stops without a position are left out. */
export function requestOf(stops: readonly DirectionsStop[], mode: string, departAt: string | null, arriveBy: boolean): DirectionsRequest | null {
  if (!canRequest(stops)) return null;
  return { stops: stops.filter((stop) => stop.position), mode, departAt, arriveBy: !!departAt && arriveBy };
}

/** A key that is the same for the same question, so it is asked once. */
export function requestKey(request: DirectionsRequest): string {
  return JSON.stringify([request.stops.map((stop) => stop.position), request.mode, request.departAt, request.arriveBy]);
}

/** Hours and minutes of a duration, rounded to the minute (at least one when it is not zero). */
export function travelTimeParts(seconds: number): { readonly hours: number; readonly minutes: number } {
  const minutes = seconds <= 0 ? 0 : Math.max(1, Math.round(seconds / 60));
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** A local date and time as `<input type="datetime-local">` and `departAt` write it: `2026-11-07T14:30`, rounded up to `step` minutes. */
export function localDateTime(date: Date, step = 5): string {
  const rounded = new Date(Math.ceil(date.getTime() / (step * 60_000)) * step * 60_000);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${rounded.getFullYear()}-${pad(rounded.getMonth() + 1)}-${pad(rounded.getDate())}T${pad(rounded.getHours())}:${pad(rounded.getMinutes())}`;
}
