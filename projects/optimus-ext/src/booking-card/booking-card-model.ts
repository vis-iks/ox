/** What is booked: it picks the icon and the words at both ends. */
export const BOOKING_KINDS = ['plane', 'train', 'bus', 'ferry', 'car', 'hotel', 'table', 'ticket', 'other'] as const;
export type BookingKind = (typeof BOOKING_KINDS)[number];

/** Where a booking stands. `held` is an option that runs out, `waiting` is not answered yet. */
export type BookingState = 'booked' | 'held' | 'waiting' | 'cancelled';

/** Where and when a booking begins or ends, in the time of that place. */
export interface BookingEnd {
  /** `2026-05-04T12:05`, or only the day. */
  readonly at: string;
  /** `Amsterdam Schiphol`. */
  readonly place?: string;
  /** A short name to put first: `AMS`. */
  readonly code?: string;
  /** What to know there: `Terminal 2, gate E9`, `Reception until 22:00`. */
  readonly detail?: string;
}

/** A line of the card's foot: `Seats`, `21A and 21C`. */
export interface BookingFact {
  readonly label: string;
  readonly value: string;
}

/** A ticket, a confirmation: something to open. */
export interface BookingFile {
  readonly name: string;
  readonly href: string;
}

/** A booking as the card shows it. */
export interface BookingCardData {
  readonly kind: BookingKind;
  /** `KL 861`, `Hotel Kawabata`. */
  readonly title: string;
  /** With whom, or what for: the airline, the number of people. */
  readonly by?: string;
  readonly from: BookingEnd;
  /** The end; without one it is a moment, such as a table. */
  readonly to?: BookingEnd | null;
  /** How long it takes, in words: `11 h 40 min`, `4 nights`. The clocks at both ends may differ, so the card does not work it out. */
  readonly duration?: string;
  readonly state?: BookingState;
  /** The code to show at the desk; it can be copied. */
  readonly code?: string;
  readonly facts?: readonly BookingFact[];
  /** The price, already formatted. */
  readonly price?: string;
  /** Something to know in time: `Check in closes at 11:05`. */
  readonly notice?: string;
  readonly files?: readonly BookingFile[];
}

const dayOf = (at: string): string => at.slice(0, 10);
const midnight = (at: string): number => Date.parse(`${dayOf(at)}T00:00Z`);

/** `12:05`, or nothing when only the day is known. */
export const bookingTime = (at: string): string => (at.length > 10 ? at.slice(11, 16) : '');

/** How many days after the beginning it ends: 1 for a night train. */
export function bookingDays({ from, to }: Pick<BookingCardData, 'from' | 'to'>): number {
  return to ? Math.round((midnight(to.at) - midnight(from.at)) / 86_400_000) : 0;
}

/** Whether the day matters more than the time: a room and a car are booked by the day. */
export const isByDay = (kind: BookingKind): boolean => kind === 'hotel' || kind === 'car';
