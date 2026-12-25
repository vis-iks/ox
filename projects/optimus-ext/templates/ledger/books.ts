import { Injectable, computed, inject, signal } from '@angular/core';
import { accountName } from './accounts';
import { BANK_LINES, CUSTOMERS, ENTRIES, FILED, INVOICES, RECEIPTS } from './data';
import { Desk, keep } from './desk';
import { bankEntry, filedEntry, invoiceEntry, receiptEntry } from './entries';
import type { BankLine, Customer, Entry, Filed, Invoice, InvoiceStatus, KeptFile, Leg, Line, Match, Receipt } from './model';
import { type Totals, isEmpty, isIncomplete, totalsOf } from './sums';
import { type VatReturn, returnOf } from './vat';
import { addDays, count, money, monthOf, quarterOf, sum, today } from './words';

/** An invoice with all that follows from it. */
export interface Standing {
  readonly invoice: Invoice;
  readonly customer: Customer | undefined;
  readonly totals: Totals;
  readonly paid: number;
  /** What is still to come in. */
  readonly open: number;
  readonly due: string;
  readonly status: InvoiceStatus;
}
export interface Suggestion {
  readonly match: Match;
  readonly label: string;
  readonly why: string;
  /** The amount and the name or number are right: nobody has to look. */
  readonly sure: boolean;
}

/** The first word of a name that says something, to know a customer or supplier again. */
const word = (name: string): string => name.toLowerCase().split(/[^\p{L}]+/u).filter((own) => own.length > 3 && !['museum', 'bakery', 'garden', 'centre', 'physio'].includes(own))[0] ?? name.toLowerCase();

/** The papers and what follows from them. Nothing is booked twice: the journal is worked out from the papers each time. Your API goes here. */
@Injectable()
export class Books {
  private readonly desk = inject(Desk);
  readonly customers = signal<readonly Customer[]>(CUSTOMERS);
  readonly invoices = signal<readonly Invoice[]>(INVOICES);
  readonly receipts = signal<readonly Receipt[]>(RECEIPTS);
  readonly bank = signal<readonly BankLine[]>(BANK_LINES);
  readonly manual = signal<readonly Entry[]>(ENTRIES);
  readonly filed = signal<readonly Filed[]>(FILED);
  private readonly made = signal(0);

  /** What came in or went out for each invoice and receipt. */
  private readonly moved = computed(() => {
    const all = new Map<string, number>();
    for (const { match, cents } of this.bank()) if (match && match.kind !== 'account') all.set(match.id, (all.get(match.id) ?? 0) + cents);
    return all;
  });
  /** The invoices, newest first and drafts on top. */
  readonly standings = computed<readonly Standing[]>(() => {
    const now = today();
    const totals = new Map(this.invoices().map((own) => [own.id, totalsOf(own.lines)]));
    const back = new Map<string, number>();
    for (const own of this.invoices()) if (own.credits && own.number) back.set(own.credits, (back.get(own.credits) ?? 0) + totals.get(own.id)!.total);
    return this.invoices().map((invoice): Standing => {
      const total = totals.get(invoice.id)!;
      const paid = this.moved().get(invoice.id) ?? 0;
      const taken = back.get(invoice.id) ?? 0;
      const open = !invoice.number || invoice.credits ? 0 : total.total + taken - paid;
      const due = addDays(invoice.date, invoice.days);
      const status = !invoice.number ? 'draft' : invoice.credits ? 'credit' : open <= 0 ? (taken && !paid ? 'credited' : 'paid') : due < now ? 'late' : paid ? 'partly' : 'open';
      return { invoice, customer: this.customers().find(({ id }) => id === invoice.customer), totals: total, paid, open, due, status };
    }).sort((a, b) => Number(!!a.invoice.number) - Number(!!b.invoice.number) || b.invoice.date.localeCompare(a.invoice.date) || (b.invoice.number ?? '').localeCompare(a.invoice.number ?? ''));
  });
  private readonly byId = computed(() => new Map(this.standings().map((own) => [own.invoice.id, own])));
  /** Every booking, newest first. */
  readonly journal = computed<readonly Entry[]>(() => [
    ...this.invoices().filter(({ number }) => number).map((own) => invoiceEntry(own, this.customerName(own))),
    ...this.receipts().filter(({ booked }) => booked).map(receiptEntry),
    ...this.bank().map(bankEntry),
    ...this.filed().map(filedEntry),
    ...this.manual(),
  ].sort((a, b) => b.date.localeCompare(a.date)));
  /** Receipts that were not booked yet. */
  readonly waiting = computed(() => this.receipts().filter(({ booked }) => !booked).length);
  readonly unmatched = computed(() => this.bank().filter(({ match }) => !match));
  readonly nextNumber = computed(() => {
    const year = today().slice(0, 4);
    const last = Math.max(0, ...this.invoices().filter(({ number }) => number?.startsWith(year)).map(({ number }) => Number(number!.slice(5))));
    return `${year}-${String(last + 1).padStart(4, '0')}`;
  });

  standing(id: string | undefined | null): Standing | undefined {
    return this.byId().get(id ?? '');
  }
  receipt(id: string | undefined): Receipt | undefined {
    return this.receipts().find((own) => own.id === id);
  }
  customerName(invoice: Invoice): string {
    return this.customers().find(({ id }) => id === invoice.customer)?.name ?? '';
  }
  /** What a receipt still has to be paid. */
  unpaid(receipt: Receipt): number {
    return (receipt.cents ?? 0) + (this.moved().get(receipt.id) ?? 0);
  }
  vat(quarter: string): VatReturn {
    return returnOf(quarter, this.invoices(), this.receipts(), this.manual());
  }
  /** The bookings that come from an invoice: the invoice itself, or what it will be, and what was paid. */
  entriesOf({ invoice, customer }: Standing): readonly Entry[] {
    const lines = invoice.lines.filter((own) => !isEmpty(own));
    return [invoiceEntry({ ...invoice, lines }, customer?.name ?? ''), ...this.bank().filter(({ match }) => match?.id === invoice.id).map(bankEntry).reverse()];
  }
  /** What a draft still needs before it can go. */
  missing({ invoice }: Standing): readonly string[] {
    const wrong = invoice.lines.filter(isIncomplete).length;
    return [
      invoice.customer ? '' : 'Choose a customer.',
      invoice.lines.every(isEmpty) ? 'Add at least one line.' : '',
      wrong ? `${wrong === 1 ? 'One line needs' : `${wrong} lines need`} a description, an account, a quantity and a price.` : '',
    ].filter(Boolean);
  }

  newId(kind: string): string {
    this.made.update((all) => all + 1);
    return `${kind}-new-${this.made()}`;
  }
  newLine(vat = 21): Line {
    return { id: this.newId('line'), text: '', account: null, quantity: 1, price: null, vat };
  }
  change(id: string, change: Partial<Invoice>): void {
    this.invoices.update((all) => all.map((own) => (own.id === id ? { ...own, ...change } : own)));
  }
  /** A new draft, open and ready to type in. */
  add(from: Partial<Invoice> = {}): string {
    const id = this.newId('invoice');
    this.invoices.update((all) => [{ id, customer: null, about: '', days: 14, lines: [this.newLine()], note: '', files: [], log: [], ...from, number: null, date: today() }, ...all]);
    this.desk.show('invoices', id);
    return id;
  }
  copy(id: string): void {
    const { customer, about, days, lines, note } = this.standing(id)!.invoice;
    this.add({ customer, about, days, note, lines: lines.map((own) => ({ ...own, id: this.newId('line') })) });
    this.desk.say('This is a copy, not sent yet');
  }
  /** An invoice that is out cannot change any more; this takes it back, all of it or the lines you leave. */
  credit(id: string): void {
    const { customer, about, number, lines } = this.standing(id)!.invoice;
    this.add({ customer, about: about || 'Credit note', credits: id, days: 0, note: `This takes back invoice ${number}.`, lines: lines.map((own) => ({ ...own, id: this.newId('line'), quantity: -(own.quantity ?? 0) })) });
  }
  remove(id: string): void {
    const undo = keep(this.invoices, this.desk.place);
    this.desk.show('invoices');
    this.invoices.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable('The draft is gone', undo);
  }
  send(id: string, to: string): void {
    const undo = keep(this.invoices);
    const own = this.standing(id)!.invoice;
    const number = this.nextNumber();
    this.change(id, { number, lines: own.lines.filter((line) => !isEmpty(line)), log: [...own.log, { at: new Date().toISOString(), text: `Sent to ${to}` }] });
    this.desk.undoable(`${own.credits ? 'Credit note' : 'Invoice'} ${number} is on its way`, undo);
  }
  remind(id: string): void {
    const undo = keep(this.invoices);
    const { invoice, customer } = this.standing(id)!;
    this.change(id, { log: [...invoice.log, { at: new Date().toISOString(), text: `${customer!.person} was reminded` }] });
    this.desk.undoable(`${customer!.person} gets a reminder`, undo);
  }
  /** A payment you know of before the bank says so. */
  pay(id: string, cents: number, date: string): void {
    const undo = keep(this.bank);
    const { invoice, customer } = this.standing(id)!;
    this.addBank({ date, name: customer!.name, text: `Invoice ${invoice.number}, by hand`, cents, match: { kind: 'invoice', id } });
    const { open } = this.standing(id)!;
    this.desk.undoable(open > 0 ? `${money(cents)} is in, ${money(open)} to go` : `Invoice ${invoice.number} is paid`, undo);
  }
  private addBank(line: Omit<BankLine, 'id'>): void {
    this.bank.update((all) => [{ ...line, id: this.newId('bank') }, ...all].sort((a, b) => b.date.localeCompare(a.date)));
  }
  addFiles(id: string, files: readonly KeptFile[]): void {
    const undo = keep(this.invoices);
    this.change(id, { files: [...this.standing(id)!.invoice.files, ...files] });
    this.desk.undoable(files.length === 1 ? `${files[0].name} goes along` : `${files.length} files go along`, undo);
  }
  meet(customer: Omit<Customer, 'id'>, invoice: string): void {
    const id = this.newId('customer');
    this.customers.update((all) => [...all, { ...customer, id }]);
    this.change(invoice, { customer: id, days: customer.days });
  }

  addReceipts(files: readonly KeptFile[]): void {
    const undo = keep(this.receipts, this.desk.place);
    const fresh = files.map((file): Receipt => ({ id: this.newId('receipt'), date: today(), booked: false, file, ...readName(file.name, this.receipts()) }));
    this.receipts.update((all) => [...fresh, ...all]);
    this.desk.show('receipts', fresh[0].id);
    this.desk.undoable(fresh.length === 1 ? `${files[0].name} is in` : `${fresh.length} receipts are in`, undo);
  }
  changeReceipt(id: string, change: Partial<Receipt>): void {
    this.receipts.update((all) => all.map((own) => (own.id === id ? { ...own, ...change } : own)));
  }
  /** Books it, and goes on with the next one that waits. */
  book(id: string): void {
    const undo = keep(this.receipts, this.desk.place);
    const { supplier } = this.receipt(id)!;
    this.changeReceipt(id, { booked: true });
    const next = this.receipts().find(({ booked }) => !booked);
    if (next) this.desk.show('receipts', next.id);
    this.desk.undoable(`${supplier} is booked`, undo);
  }
  removeReceipt(id: string): void {
    const undo = keep(this.receipts, this.bank, this.desk.place);
    this.desk.show('receipts');
    this.receipts.update((all) => all.filter((own) => own.id !== id));
    this.bank.update((all) => all.map((own) => (own.match?.id === id ? { ...own, match: null } : own)));
    this.desk.undoable('The receipt is gone', undo);
  }

  match(line: string, match: Match | null): void {
    const undo = keep(this.bank);
    this.bank.update((all) => all.map((own) => (own.id === line ? { ...own, match } : own)));
    this.desk.undoable(match ? `Matched with ${this.matchName(match).replace(/^Invoice/, 'invoice')}` : 'This one is open again', undo);
  }
  /** All that nobody has to look at. */
  matchSure(): void {
    const undo = keep(this.bank);
    const sure = new Map(this.unmatched().map((own) => [own.id, this.suggest(own)] as const).filter(([, own]) => own?.sure));
    this.bank.update((all) => all.map((own) => (sure.has(own.id) ? { ...own, match: sure.get(own.id)!.match } : own)));
    this.desk.undoable(`${count(sure.size, 'line')} matched`, undo);
  }
  matchName({ kind, id }: Match): string {
    if (kind === 'account') return accountName(id);
    if (kind === 'receipt') return this.receipt(id)?.supplier ?? '';
    const own = this.standing(id);
    return own ? `Invoice ${own.invoice.number}` : '';
  }
  /** What a line of the bank is most likely for. */
  suggest(line: BankLine): Suggestion | null {
    const text = `${line.name} ${line.text}`.toLowerCase();
    if (line.cents > 0) {
      const open = this.standings().filter((own) => own.open > 0);
      const called = open.find(({ invoice }) => text.includes(invoice.number!));
      const same = open.find((own) => own.open === line.cents && own.customer && text.includes(word(own.customer.name))) ?? open.find((own) => own.open === line.cents);
      const found = called ?? same;
      if (!found) return null;
      const exact = found.open === line.cents;
      const known = found === called || text.includes(word(found.customer!.name));
      return { match: { kind: 'invoice', id: found.invoice.id }, label: `Invoice ${found.invoice.number}, ${found.customer!.name}`, why: exact && known ? 'Same amount and name' : exact ? 'Same amount, another name' : `${money(found.open)} is open`, sure: exact && known };
    }
    const bill = this.receipts().find((own) => own.booked && this.unpaid(own) === -line.cents && text.includes(word(own.supplier)));
    if (bill) return { match: { kind: 'receipt', id: bill.id }, label: `${bill.supplier}, ${bill.file.name}`, why: 'Same amount and name', sure: true };
    const before = this.bank().find((own) => own.match?.kind === 'account' && own.name === line.name && own.text === line.text);
    return before ? { match: before.match!, label: accountName(before.match!.id), why: 'As the last time', sure: true } : null;
  }

  enter(date: string, text: string, legs: readonly Leg[]): void {
    const undo = keep(this.manual);
    this.manual.update((all) => [...all, { id: this.newId('entry'), date, text, legs }]);
    this.desk.undoable(`${text} is booked`, undo);
  }
  file(quarter: string): void {
    const undo = keep(this.filed);
    const { owed, claimed } = this.vat(quarter);
    this.filed.update((all) => [{ quarter, owed, claimed, at: today() }, ...all]);
    this.desk.undoable(`The return for ${quarter} is in`, undo);
  }
  /** What a balance or a result was made of, between two days. */
  balances(from: string | null, to: string): ReadonlyMap<string, number> {
    const all = new Map<string, number>();
    for (const { date, legs } of this.journal()) if ((!from || date >= from) && date <= to) for (const { account, debit, credit } of legs) all.set(account, (all.get(account) ?? 0) + debit - credit);
    return all;
  }
  /** What was invoiced without VAT in a month (`2026-12`) or a quarter (`2026-Q4`). */
  sold(period: string): number {
    return sum(this.standings().filter(({ invoice: { number, date } }) => number && (period.includes('Q') ? quarterOf(date) : monthOf(date)) === period).map(({ totals }) => totals.net));
  }
}

/** What the name of a file gives away: `papierhuis 18,40.pdf`. A known supplier brings the account and the VAT along. */
export function readName(name: string, known: readonly Receipt[]): Pick<Receipt, 'supplier' | 'cents' | 'vat' | 'account'> {
  const bare = name.replace(/\.\w+$/, '');
  const amount = bare.match(/(\d+)[.,](\d{2})(?!\d)/);
  const words = bare.replace(amount?.[0] ?? '', '').replace(/[\d_\-.]+/g, ' ').trim().toLowerCase();
  const same = words ? known.find((own) => own.supplier && (own.supplier.toLowerCase().includes(words) || words.includes(word(own.supplier)))) : undefined;
  return { supplier: same?.supplier ?? '', cents: amount ? Number(amount[1]) * 100 + Number(amount[2]) : null, vat: same?.vat ?? 21, account: same?.account ?? null };
}
