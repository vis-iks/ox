import { type OpeningMinutes, openingSpansOn } from 'optimus-ext/opening-hours';
import type { Slot } from './day';
import type { Booking, Place, Trip } from './model';
import { addDays, count, daysOf, lasting, timeOf, toDate, weekdayName } from './words';

export type WarningKind = 'closed' | 'early' | 'shuts' | 'late' | 'bed' | 'long' | 'hold';
/** Something in the plan that will not work, or is easy to forget. */
export interface Warning {
  readonly id: string;
  readonly kind: WarningKind;
  readonly day: string;
  /** The stop it is about; none for a whole day. */
  readonly stop: string | null;
  /** Beside the stop: `Closed on Monday`. */
  readonly short: string;
  /** On its own: `Kyoto National Museum is closed on Monday`. */
  readonly text: string;
}

/** The hours of a place on a day, for what always is open the whole day. */
export const hoursOn = (place: Pick<Place, 'hours' | 'closed'>, day: string): readonly OpeningMinutes[] => (place.hours ? openingSpansOn(place.hours, toDate(day), place.closed) : [{ from: 0, to: 1440 }]);

/** What is wrong with a day. */
export function warningsOf(day: string, slots: readonly Slot[]): readonly Warning[] {
  const found: Warning[] = [];
  const add = (kind: WarningKind, slot: Slot | null, short: string, text: string): void => void found.push({ id: `${kind} ${slot?.stop.id ?? day}`, kind, day, stop: slot?.stop.id ?? null, short, text });
  for (const slot of slots) {
    if (slot.stop.done) continue;
    if (slot.late > 0) {
      const what = slot.early ? `${lasting(slot.early)} before it leaves` : `at ${timeOf(slot.fixed!)}`;
      add('late', slot, `${lasting(slot.late)} too late`, `You get to ${slot.title} ${lasting(slot.late)} too late to be there ${what}`);
    }
    const place = slot.place;
    if (!place?.hours || slot.booking?.kind === 'hotel') continue;
    const spans = hoursOn(place, day);
    if (!spans.length) {
      add('closed', slot, `Closed on ${weekdayName(day)}`, `${place.name} is closed on ${weekdayName(day)}`);
      continue;
    }
    const span = spans.find(({ from, to }) => slot.start >= from && slot.start < to);
    const next = spans.find(({ from }) => from > slot.start);
    if (!span && next) add('early', slot, `Opens at ${timeOf(next.from)}`, `${place.name} opens at ${timeOf(next.from)}, and you are there at ${timeOf(slot.start)}`);
    else if (!span) add('shuts', slot, `Closed after ${timeOf(spans.at(-1)!.to)}`, `${place.name} closes at ${timeOf(spans.at(-1)!.to)}, before you get there`);
    else if (slot.end > span.to + 10) add('shuts', slot, `Closes at ${timeOf(span.to)}`, `${place.name} closes at ${timeOf(span.to)}, ${lasting(slot.end - span.to)} before you leave`);
  }
  const last = slots.at(-1);
  if (last && last.end > 1440 + 30 && last.booking?.kind !== 'plane') add('long', null, `Until ${timeOf(last.end)}`, `This day goes on until ${timeOf(last.end)}`);
  return found;
}

/** The nights without a bed: no hotel, and not on the way either. */
export function nightsWithoutBed(trip: Pick<Trip, 'from' | 'to'>, bookings: readonly Booking[]): readonly string[] {
  if (!trip.from || !trip.to) return [];
  return daysOf(trip.from, trip.to).slice(0, -1).filter((day) => !bookings.some(({ kind, state, from, to }) => state !== 'cancelled' && to && (kind === 'hotel' || kind === 'plane' || kind === 'train' || kind === 'ferry' || kind === 'bus') && from.at.slice(0, 10) <= day && to.at.slice(0, 10) > day));
}
/** Nights in a row, as one line each. */
export function bedWarnings(nights: readonly string[]): readonly Warning[] {
  const runs: string[][] = [];
  for (const night of nights) {
    if (runs.at(-1) && addDays(runs.at(-1)!.at(-1)!, 1) === night) runs.at(-1)!.push(night);
    else runs.push([night]);
  }
  return runs.map((run) => ({ id: `bed ${run[0]}`, kind: 'bed', day: run[0], stop: null, short: 'No bed yet', text: run.length === 1 ? `No bed yet for the night of ${weekdayName(run[0])}` : `No bed yet for ${count(run.length, 'night')} from ${weekdayName(run[0])}` }));
}
