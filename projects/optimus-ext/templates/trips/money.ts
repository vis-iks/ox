import { type AmountSplit, splitAmount } from 'optimus-ext/amount-split';
import type { Cost, Currency, Payment } from './model';
import { LOCALE } from './words';

/** What one euro buys. Rates of the example: take them from your bank or from a rate service, and keep the rate with the cost. */
export const RATES: Readonly<Record<Currency, number>> = { EUR: 1, JPY: 163, GBP: 0.85, USD: 1.08 };
export const CURRENCIES: readonly { readonly id: Currency; readonly name: string }[] = [{ id: 'EUR', name: 'Euro' }, { id: 'JPY', name: 'Yen' }, { id: 'GBP', name: 'Pound' }, { id: 'USD', name: 'Dollar' }];
export const decimals = (currency: Currency): number => (currency === 'JPY' ? 0 : 2);
export const inEuro = (amount: number, currency: Currency): number => amount / RATES[currency];

const formats = new Map<string, Intl.NumberFormat>();
/** `€1,204`, `¥12,000`, `€8.50`: cents only when there are any. */
export function money(amount: number, currency: Currency = 'EUR'): string {
  const whole = Math.abs(amount - Math.round(amount)) < 0.005 || Math.abs(amount) >= 1000;
  const key = `${currency} ${whole}`;
  if (!formats.has(key)) formats.set(key, new Intl.NumberFormat(LOCALE, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }));
  return formats.get(key)!.format(amount);
}

/** `€1,286.32`, with the cents always: for what somebody has to pay. */
export const exact = (amount: number): string => amount.toLocaleString(LOCALE, { style: 'currency', currency: 'EUR' });

/** Everybody the same. */
export const evenly = (...people: readonly string[]): AmountSplit => ({ way: 'even', parts: Object.fromEntries(people.map((id) => [id, 1])) });
/** What everybody takes of a cost, in euros. */
export function partsOf(cost: Pick<Cost, 'amount' | 'currency' | 'split'>): Readonly<Record<string, number>> {
  return Object.fromEntries(Object.entries(splitAmount(cost.amount, cost.split, decimals(cost.currency))).map(([id, part]) => [id, inEuro(part, cost.currency)]));
}

export interface Balance {
  readonly paid: number;
  readonly share: number;
  /** Above zero they get money back. */
  readonly open: number;
}
/** What everybody paid, what they should have, and what is open after the payments between them. */
export function balancesOf(people: readonly string[], costs: readonly Cost[], payments: readonly Payment[]): Readonly<Record<string, Balance>> {
  const all = Object.fromEntries(people.map((id) => [id, { paid: 0, share: 0, open: 0 }]));
  const own = (id: string) => (all[id] ??= { paid: 0, share: 0, open: 0 });
  for (const cost of costs) {
    own(cost.by).paid += inEuro(cost.amount, cost.currency);
    for (const [id, part] of Object.entries(partsOf(cost))) own(id).share += part;
  }
  for (const id of Object.keys(all)) all[id].open = all[id].paid - all[id].share;
  for (const { from, to, amount } of payments) {
    own(from).open += amount;
    own(to).open -= amount;
  }
  return all;
}
