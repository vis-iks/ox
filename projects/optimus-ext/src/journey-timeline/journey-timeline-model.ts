import type { CrowdingLevel } from 'optimus-ext/crowding';
import type { TransitMode, TransitTime } from 'optimus-ext/transit-line';

/** A stop of a journey, or the place it starts or ends. */
export interface JourneyStop {
  readonly name: string;
  readonly time: TransitTime;
  /** Where the vehicle stops, and where it was planned to. */
  readonly platform?: string | null;
  readonly plannedPlatform?: string | null;
  readonly cancelled?: boolean;
  /** The address of the stop's own page; the name is then a link. */
  readonly href?: string | null;
  /** On a trip that is under way: a stop it has `passed`, or the `next` one. */
  readonly live?: 'passed' | 'next' | null;
  /** A line under the name: `Exit on the right`. */
  readonly note?: string | null;
}

/** One thing to know about a ride, in its details: `Seats`, `374`. */
export interface JourneyFact {
  readonly label: string;
  readonly value: string;
}

/** Something a vehicle has on board: an icon (a class, `pi pi-wifi`) or a few letters (`WC`), and what it means. */
export interface JourneyAmenity {
  readonly label: string;
  readonly icon?: string;
  readonly short?: string;
}

/** One part of a journey: a ride, or a stretch travelled yourself (`walk`, `bike`, `run`, `car`). */
export interface JourneyLeg<T = unknown> {
  readonly mode: TransitMode;
  readonly from: JourneyStop;
  readonly to: JourneyStop;
  readonly durationMin: number;
  /** The line, with its own colour when it has one (`ox-transit-line`). */
  readonly line?: string | null;
  readonly color?: string | null;
  readonly textColor?: string | null;
  /** What the vehicle says on its front: where it goes. */
  readonly headsign?: string | null;
  /** Who runs it, with the trip's number if you like: `NS 3118`. */
  readonly operator?: string | null;
  /** The stops in between. */
  readonly stops?: readonly JourneyStop[];
  /** Metres, of a stretch travelled yourself. */
  readonly distance?: number | null;
  readonly crowding?: CrowdingLevel | null;
  readonly cancelled?: boolean;
  /** What the operator says about this ride. */
  readonly alerts?: readonly string[];
  /** Of a ride: the minutes there are to change from the ride before it. */
  readonly transferMin?: number | null;
  /** Of a ride: how you change, `Same platform`; "Change" without it. */
  readonly transferNote?: string | null;
  /** Minutes to wait: after a stretch travelled yourself, or once you have changed to this ride. */
  readonly waitMin?: number | null;
  /** What to know about the ride, shown when it is folded out: its number, its seats. */
  readonly facts?: readonly JourneyFact[];
  /** What it has on board, shown under the facts. */
  readonly amenities?: readonly JourneyAmenity[];
  /** `oxJourneyTimelineDetails` has something for this leg, so it folds out. */
  readonly details?: boolean;
  /** Yours: comes back with the leg in the template. */
  readonly data?: T;
}

/** Whether a stretch is travelled without public transport, so it is drawn as the way between two rides. */
export function isOwnWay(mode: TransitMode): boolean {
  return mode === 'walk' || mode === 'bike' || mode === 'run' || mode === 'car';
}

/** Which stops a leg shows: a ride both, a stretch travelled yourself only the start or the end of the whole journey. */
export function legEnds(legs: readonly Pick<JourneyLeg, 'mode'>[], index: number): { readonly from: boolean; readonly to: boolean } {
  const own = isOwnWay(legs[index].mode);
  return { from: !own || index === 0, to: !own || index === legs.length - 1 };
}

/** When it leaves or arrives, in minutes after midnight with the delay counted in; `null` for a time that is not written as `08:23`. */
function minutesOf(time: TransitTime): number | null {
  const parts = /^(\d{1,2}):(\d{2})$/.exec(time.planned.trim());
  return parts ? Number(parts[1]) * 60 + Number(parts[2]) + (time.delay ?? 0) : null;
}

/** How many minutes the journey takes from door to door, past midnight too. Times in another notation than `08:23` are not read: then it is the legs, changes and waits together. */
export function journeyMinutes(legs: readonly JourneyLeg[]): number {
  if (!legs.length) return 0;
  const [start, end] = [minutesOf(legs[0].from.time), minutesOf(legs[legs.length - 1].to.time)];
  if (start !== null && end !== null) return (((end - start) % 1440) + 1440) % 1440;
  return legs.reduce((sum, leg) => sum + leg.durationMin + (leg.transferMin ?? 0) + (leg.waitMin ?? 0), 0);
}
