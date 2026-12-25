import type { Line } from './model';
import { sum } from './words';

/** Half a cent goes away from zero, so that a credit note takes back exactly what was asked. */
const round = (cents: number): number => Math.sign(cents) * Math.round(Number(Math.abs(cents).toFixed(6)));

/** Cents, so that totals never drift. */
export function lineCents(line: Pick<Line, 'quantity' | 'price'>): number {
  return round((line.quantity ?? 0) * (line.price ?? 0) * 100);
}

export interface VatPart {
  readonly rate: number;
  readonly base: number;
  readonly vat: number;
}
/** The VAT per rate over the rate's whole base, as an invoice rounds it. */
export function vatPerRate(lines: readonly Pick<Line, 'quantity' | 'price' | 'vat'>[]): readonly VatPart[] {
  const bases = new Map<number, number>();
  for (const line of lines) bases.set(line.vat, (bases.get(line.vat) ?? 0) + lineCents(line));
  return [...bases].filter(([, base]) => base !== 0).sort(([a], [b]) => b - a).map(([rate, base]) => ({ rate, base, vat: round((base * rate) / 100) }));
}

export interface Totals {
  readonly net: number;
  readonly vat: readonly VatPart[];
  readonly total: number;
}
export function totalsOf(lines: readonly Line[]): Totals {
  const vat = vatPerRate(lines);
  const net = sum(lines.map(lineCents));
  return { net, vat, total: net + sum(vat.map((own) => own.vat)) };
}

/** What is VAT in an amount that has it in it. */
export const vatWithin = (cents: number, rate: number): number => round((cents * rate) / (100 + rate));

/** Nothing typed yet: skipped, not wrong. */
export const isEmpty = (line: Line): boolean => !line.text.trim() && line.price === null;
export const isIncomplete = (line: Line): boolean => !isEmpty(line) && (!line.text.trim() || line.account === null || line.quantity === null || line.price === null);
