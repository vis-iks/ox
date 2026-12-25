import type { TransitMode } from 'optimus-ext/transit-line';

/** The way from a stop to the next one. */
export interface ItineraryWay {
  readonly mode: TransitMode;
  readonly minutes?: number;
  /** More about it: `900 m`, `line 28`. */
  readonly detail?: string;
}

/** A stop of the day, or of a round: a place, a customer, a talk. */
export interface ItineraryStop {
  readonly id: string;
  readonly title: string;
  /** When it begins, as it is shown: `09:30`. */
  readonly time?: string | null;
  /** When it is over. */
  readonly until?: string | null;
  /** The time is agreed with somebody, so it stands out from the times that follow from the plan. */
  readonly fixed?: boolean;
  readonly detail?: string;
  /** What is wrong with it, in a few words: `Closed on Monday`. */
  readonly problem?: string | null;
  /** An icon class in place of its number, for what is no stop of its own: a flight, a note. */
  readonly icon?: string | null;
  /** Its own colour, in place of the list's. */
  readonly color?: string | null;
  /** Behind you, or where you are now. */
  readonly state?: 'done' | 'now' | null;
  /** Stays where it is: it cannot be dragged. */
  readonly locked?: boolean;
  /** The way to the next stop. */
  readonly way?: ItineraryWay | null;
}

/** A stop that was moved, within a list or from one to another. */
export interface ItineraryMove {
  readonly id: string;
  /** The `listId` it came from and the one it goes to. */
  readonly from: string;
  readonly to: string;
  readonly fromIndex: number;
  /** Its place in the new list, once it is out of the old one. */
  readonly toIndex: number;
}

/** A stop that was moved past an end of its list with the keyboard. */
export interface ItineraryStep {
  readonly id: string;
  readonly from: string;
  readonly past: 'start' | 'end';
}

/** The number of every stop that has one: those with an icon do not count. A map beside the list can use the same. */
export function stopNumbers(stops: readonly Pick<ItineraryStop, 'id' | 'icon'>[]): ReadonlyMap<string, number> {
  const numbers = new Map<string, number>();
  for (const { id, icon } of stops) if (!icon) numbers.set(id, numbers.size + 1);
  return numbers;
}

/** The lists after a move. */
export function applyItineraryMove<T extends { readonly id: string }>(lists: Readonly<Record<string, readonly T[]>>, { id, from, to, toIndex }: ItineraryMove): Readonly<Record<string, readonly T[]>> {
  const stop = lists[from]?.find((own) => own.id === id);
  if (!stop) return lists;
  const left = { ...lists, [from]: lists[from].filter((own) => own !== stop) };
  const target = left[to] ?? [];
  return { ...left, [to]: [...target.slice(0, toIndex), stop, ...target.slice(toIndex)] };
}
