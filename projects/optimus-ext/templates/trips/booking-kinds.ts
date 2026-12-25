import type { Booking, CostKind, PlaceKind } from './model';

/** What you can book, and the words of its form. */
export interface BookingWords {
  readonly id: Booking['kind'];
  readonly name: string;
  readonly icon: string;
  readonly title: string;
  readonly by: string;
  /** What the two ends are called; a table and a ticket have one. */
  readonly from: string;
  readonly to?: string;
  /** Where it can begin and end. */
  readonly places: readonly PlaceKind[];
  /** It ends where it began: a room, a car. */
  readonly same?: boolean;
  readonly times: readonly [string, string?];
  readonly cost: CostKind;
}
export const BOOKING_WORDS: readonly BookingWords[] = [
  { id: 'plane', name: 'Flight', icon: 'pi pi-send', title: 'Flight SK 861', by: 'Airline', from: 'From', to: 'To', places: ['airport'], times: ['11:00', '13:00'], cost: 'travel' },
  { id: 'train', name: 'Train', icon: 'pi pi-directions', title: 'Night train to Porto', by: 'Railway', from: 'From', to: 'To', places: ['station'], times: ['09:00', '12:00'], cost: 'travel' },
  { id: 'bus', name: 'Bus', icon: 'pi pi-truck', title: 'Bus to Nara', by: 'Company', from: 'From', to: 'To', places: ['station'], times: ['09:00', '11:00'], cost: 'travel' },
  { id: 'ferry', name: 'Boat', icon: 'pi pi-compass', title: 'Ferry to Skye', by: 'Company', from: 'From', to: 'To', places: [], times: ['09:00', '10:00'], cost: 'travel' },
  { id: 'car', name: 'Car', icon: 'pi pi-car', title: 'A small car', by: 'Company', from: 'Pick up', to: 'Bring back', places: ['airport', 'station'], same: true, times: ['09:00', '17:00'], cost: 'travel' },
  { id: 'hotel', name: 'Bed', icon: 'pi pi-moon', title: 'Hotel Kawabata', by: 'Which room', from: 'Check in', to: 'Check out', places: ['hotel'], same: true, times: ['15:00', '11:00'], cost: 'stay' },
  { id: 'table', name: 'Table', icon: 'pi pi-shop', title: 'Soba Minamoto', by: 'For how many', from: 'When', places: ['food', 'cafe', 'bar'], times: ['19:00'], cost: 'food' },
  { id: 'ticket', name: 'Ticket', icon: 'pi pi-ticket', title: 'Shibuya Lookout', by: 'How many tickets', from: 'When', places: ['museum', 'view', 'sight', 'castle', 'temple', 'park'], times: ['10:00'], cost: 'tickets' },
];
export const bookingWords = (kind: Booking['kind']): BookingWords => BOOKING_WORDS.find(({ id }) => id === kind) ?? BOOKING_WORDS.at(-1)!;
