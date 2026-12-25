import { CLAIM, RATES, VAT_OWED } from './accounts';
import type { Entry, Invoice, Receipt } from './model';
import { type VatPart, vatPerRate, vatWithin } from './sums';
import { quarterOf, sum } from './words';

/** What goes on the VAT return of a quarter. */
export interface VatReturn {
  readonly quarter: string;
  readonly sales: readonly VatPart[];
  readonly invoices: number;
  readonly owed: number;
  readonly receipts: number;
  readonly claimed: number;
  /** Booked by hand on the VAT accounts, and part of the two amounts. */
  readonly byHand: number;
}

/** Works it out from the papers, so that every amount can be found back. */
export function returnOf(quarter: string, invoices: readonly Invoice[], receipts: readonly Receipt[], manual: readonly Entry[] = []): VatReturn {
  const sold = invoices.filter((own) => own.number && quarterOf(own.date) === quarter);
  const bought = receipts.filter((own) => own.booked && quarterOf(own.date) === quarter);
  // Per invoice, as each one rounds its own VAT.
  const parts = sold.flatMap(({ lines }) => vatPerRate(lines));
  const sales = RATES.map(({ rate }) => {
    const own = parts.filter((part) => part.rate === rate);
    return { rate, base: sum(own.map(({ base }) => base)), vat: sum(own.map(({ vat }) => vat)) };
  });
  const legs = manual.filter(({ date }) => quarterOf(date) === quarter).flatMap((own) => own.legs);
  const owedByHand = sum(legs.filter(({ account }) => account === VAT_OWED).map(({ debit, credit }) => credit - debit));
  const claimedByHand = sum(legs.filter(({ account }) => account === CLAIM).map(({ debit, credit }) => debit - credit));
  return {
    quarter,
    sales,
    invoices: sold.length,
    owed: sum(sales.map(({ vat }) => vat)) + owedByHand,
    receipts: bought.length,
    claimed: sum(bought.map((own) => vatWithin(own.cents ?? 0, own.vat))) + claimedByHand,
    byHand: owedByHand - claimedByHand,
  };
}
