import { BANK, CLAIM, CUSTOMERS_OWE, SUPPLIERS, UNSORTED, VAT_DUE, VAT_OWED } from './accounts';
import type { BankLine, Entry, Filed, Invoice, Leg, Receipt } from './model';
import { lineCents, totalsOf, vatWithin } from './sums';
import { daysOf, quarterName, sum } from './words';

/** An amount below zero goes to the other side. */
const debit = (account: string, cents: number): Leg => ({ account, debit: Math.max(cents, 0), credit: Math.max(-cents, 0) });
const credit = (account: string, cents: number): Leg => debit(account, -cents);
const filled = (legs: readonly Leg[]): readonly Leg[] => legs.filter((leg) => leg.debit || leg.credit);

/** The customer owes you the whole amount; the work is income, and the VAT is not yours. */
export function invoiceEntry(invoice: Invoice, customer: string): Entry {
  const { total, vat } = totalsOf(invoice.lines);
  const income = new Map<string, number>();
  for (const line of invoice.lines) income.set(line.account ?? UNSORTED, (income.get(line.account ?? UNSORTED) ?? 0) + lineCents(line));
  return {
    id: `entry-${invoice.id}`,
    date: invoice.date,
    text: `${invoice.credits ? 'Credit note' : 'Invoice'} ${invoice.number ?? ''} ${customer}`.replace(/ +/g, ' ').trim(),
    legs: filled([debit(CUSTOMERS_OWE, total), ...[...income].map(([account, cents]) => credit(account, cents)), credit(VAT_OWED, sum(vat.map((own) => own.vat)))]),
    from: { page: 'invoices', id: invoice.id },
  };
}

/** What you bought is a cost, the VAT in it you get back, and you owe the supplier the whole amount. */
export function receiptEntry(receipt: Receipt): Entry {
  const cents = receipt.cents ?? 0;
  const vat = vatWithin(cents, receipt.vat);
  return {
    id: `entry-${receipt.id}`,
    date: receipt.date,
    text: receipt.supplier || 'Receipt',
    legs: filled([debit(receipt.account ?? UNSORTED, cents - vat), debit(CLAIM, vat), credit(SUPPLIERS, cents)]),
    from: { page: 'receipts', id: receipt.id },
  };
}

/** Money in or out of the bank, against what it was for, the debit side first. What nobody has matched yet waits on an account of its own. */
export function bankEntry(line: BankLine): Entry {
  const other = !line.match ? UNSORTED : line.match.kind === 'invoice' ? CUSTOMERS_OWE : line.match.kind === 'receipt' ? SUPPLIERS : line.match.id;
  const legs = [debit(BANK, line.cents), credit(other, line.cents)];
  return { id: `entry-${line.id}`, date: line.date, text: `${line.cents < 0 ? 'Paid to' : 'Received from'} ${line.name}`, legs: line.cents < 0 ? legs.reverse() : legs, from: { page: 'bank', id: line.id } };
}

/** The VAT of a quarter becomes one amount to pay. */
export function filedEntry({ quarter, owed, claimed }: Filed): Entry {
  return { id: `entry-${quarter}`, date: daysOf(quarter)[1], text: `VAT return, ${quarterName(quarter)}`, legs: filled([debit(VAT_OWED, owed), credit(CLAIM, claimed), credit(VAT_DUE, owed - claimed)]), from: { page: 'vat', id: quarter } };
}

export interface Side {
  readonly debit: number;
  readonly credit: number;
}
export const sidesOf = (legs: readonly Leg[]): Side => ({ debit: sum(legs.map((leg) => leg.debit)), credit: sum(legs.map((leg) => leg.credit)) });
