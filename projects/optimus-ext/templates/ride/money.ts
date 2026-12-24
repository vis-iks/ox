import type { Car } from './data';
import type { Way } from './router';

export interface Price {
  readonly lines: readonly { readonly label: string; readonly amount: number }[];
  readonly total: number;
}
export interface Extras {
  /** More when everybody wants a car: 1.2 is a fifth on top. */
  readonly busy?: number;
  /** Stops between the first and the last. */
  readonly stops?: number;
  readonly reserved?: boolean;
  /** By the hour: how many. */
  readonly hours?: number;
  readonly promo?: Promo | null;
}
export interface Promo {
  readonly code: string;
  readonly text: string;
  /** A part of the price, or euros. */
  readonly part?: number;
  readonly euros?: number;
}
export const PROMOS: readonly Promo[] = [
  { code: 'WEEKEND20', text: '20% off your next ride', part: 0.2 },
  { code: 'FIVE', text: '€ 5 off', euros: 5 },
];

export const euro = (amount: number): string => `${amount < 0 ? '−' : ''}€ ${Math.abs(amount).toFixed(2)}`;
const cents = (amount: number): number => Math.round(amount * 100) / 100;

/** What a ride costs, line by line. */
export function priceOf(car: Pick<Car, 'start' | 'km' | 'minute' | 'hour' | 'least'>, way: Pick<Way, 'metres' | 'seconds'>, extras: Extras = {}): Price {
  const lines: { label: string; amount: number }[] = [];
  const add = (label: string, amount: number): void => void (cents(amount) && lines.push({ label, amount: cents(amount) }));
  const sum = (): number => lines.reduce((all, line) => all + line.amount, 0);
  if (extras.hours) add(`${extras.hours} ${extras.hours === 1 ? 'hour' : 'hours'}, up to ${extras.hours * 20} km`, extras.hours * car.hour);
  else {
    add('To start', car.start);
    add(`${(way.metres / 1000).toFixed(1)} km`, (way.metres / 1000) * car.km);
    add(`${Math.max(1, Math.round(way.seconds / 60))} minutes`, Math.max(1, Math.round(way.seconds / 60)) * car.minute);
    add('Up to the lowest price', Math.max(0, car.least - sum()));
    if (extras.busy && extras.busy > 1) add('Busy hour', sum() * (extras.busy - 1));
  }
  if (extras.stops) add(extras.stops === 1 ? 'A stop on the way' : `${extras.stops} stops on the way`, extras.stops * 1.5);
  if (extras.reserved) add('Reserved', 2);
  if (extras.promo) add(extras.promo.code, -Math.min(sum(), extras.promo.euros ?? sum() * (extras.promo.part ?? 0)));
  return { lines, total: cents(sum()) };
}

/** How many people want a car: more in the rush hour and at night in the weekend. */
export function busyAt(at: Date): number {
  const [day, hour] = [at.getDay(), at.getHours()];
  if (day % 6 && (hour === 8 || hour === 17 || hour === 18)) return 1.3;
  return (day === 6 && hour < 4) || (day === 0 && hour < 4) || (day > 4 && hour > 21) ? 1.4 : 1;
}

export const digits = (text: string): string => text.replace(/\D/g, '');
/** The check digit of a card number. */
export function isCard(text: string): boolean {
  const number = digits(text);
  if (number.length < 13 || number.length > 19) return false;
  return [...number].reverse().reduce((sum, digit, index) => sum + (index % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][+digit] : +digit), 0) % 10 === 0;
}
/** `04 / 27` that has not passed. */
export function isExpiry(text: string, now = new Date()): boolean {
  const [month, year] = [Number(digits(text).slice(0, 2)), 2000 + Number(digits(text).slice(2, 4))];
  return digits(text).length === 4 && month > 0 && month < 13 && new Date(year, month) > now;
}
