export type Page = 'invoices' | 'receipts' | 'bank' | 'books' | 'vat';
/** Where you are: a page, and what is open on it. */
export interface Place {
  readonly page: Page;
  readonly id?: string;
}

export type AccountKind = 'have' | 'owe' | 'own' | 'income' | 'cost';
export interface Account {
  readonly id: string;
  readonly name: string;
  readonly kind: AccountKind;
}

export interface Customer {
  readonly id: string;
  readonly name: string;
  readonly person: string;
  readonly email: string;
  readonly street: string;
  readonly town: string;
  /** Within how many days they pay. */
  readonly days: number;
}

export interface Line {
  readonly id: string;
  readonly text: string;
  readonly account: string | null;
  readonly quantity: number | null;
  /** In euros, without VAT. */
  readonly price: number | null;
  /** The rate, in percent. */
  readonly vat: number;
}
export interface KeptFile {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly type: string;
  /** Where the file is; without it the example draws one. */
  readonly href?: string;
}
export interface Happening {
  readonly at: string;
  readonly text: string;
}
export interface Invoice {
  readonly id: string;
  /** Given when it is sent, so that no number is ever left out. */
  readonly number: string | null;
  readonly customer: string | null;
  readonly about: string;
  readonly date: string;
  readonly days: number;
  readonly lines: readonly Line[];
  readonly note: string;
  readonly files: readonly KeptFile[];
  readonly log: readonly Happening[];
  /** The invoice this one takes back. */
  readonly credits?: string;
}
export type InvoiceStatus = 'draft' | 'open' | 'partly' | 'late' | 'paid' | 'credited' | 'credit';

export interface Receipt {
  readonly id: string;
  readonly supplier: string;
  readonly date: string;
  /** With the VAT in it. */
  readonly cents: number | null;
  readonly vat: number;
  readonly account: string | null;
  readonly file: KeptFile;
  readonly booked: boolean;
}

/** What a line of the bank is for. */
export type Match = { readonly kind: 'invoice' | 'receipt' | 'account'; readonly id: string };
export interface BankLine {
  readonly id: string;
  readonly date: string;
  readonly name: string;
  readonly text: string;
  /** Below zero when you paid. */
  readonly cents: number;
  readonly match: Match | null;
}

export interface Leg {
  readonly account: string;
  readonly debit: number;
  readonly credit: number;
}
/** One booking: what is on the left adds up to what is on the right. */
export interface Entry {
  readonly id: string;
  readonly date: string;
  readonly text: string;
  readonly legs: readonly Leg[];
  /** The paper it comes from; an entry you typed yourself has none. */
  readonly from?: Place;
}
/** A VAT return that was sent in. */
export interface Filed {
  readonly quarter: string;
  readonly at: string;
  readonly owed: number;
  readonly claimed: number;
}
