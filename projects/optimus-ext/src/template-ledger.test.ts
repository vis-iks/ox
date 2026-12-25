import { By } from '@angular/platform-browser';
import { LedgerPage } from '../templates/ledger';
import { ACCOUNTS } from '../templates/ledger/accounts';
import { Books, readName } from '../templates/ledger/books';
import { Desk } from '../templates/ledger/desk';
import { sidesOf } from '../templates/ledger/entries';
import { EntryDialog } from '../templates/ledger/entry-dialog';
import type { Page } from '../templates/ledger/model';
import { lineCents, vatPerRate, vatWithin } from '../templates/ledger/sums';
import { returnOf } from '../templates/ledger/vat';
import { dayFromNow, deadlineOf, money, quarterBefore, quarterName, quarterOf, sum, today } from '../templates/ledger/words';
import { dropFiles, openPage } from '../testing/page';

async function open(page: Page = 'invoices', id?: string) {
  const own = await openPage(LedgerPage);
  const { injector } = own.fixture.debugElement;
  const [desk, books] = [injector.get(Desk), injector.get(Books)];
  const go = async (next: Page, what?: string) => {
    desk.show(next, what);
    await own.fixture.whenStable();
  };
  await go(page, id);
  const drop = async (selector: string, ...files: File[]) => {
    dropFiles(selector, ...files);
    await own.fixture.whenStable();
  };
  const text = () => own.host.textContent!.replace(/\s+/g, ' ');
  return { ...own, desk, books, go, drop, text };
}

describe('the sums of the ledger', () => {
  it('counts in cents, the VAT per rate', () => {
    const line = (quantity: number, price: number, vat: number) => ({ quantity, price, vat });
    expect(lineCents(line(3, 0.1, 21))).toBe(30);
    expect(vatPerRate([line(1, 0.03, 21), line(1, 0.03, 21), line(1, 10, 9)])).toEqual([{ rate: 21, base: 6, vat: 1 }, { rate: 9, base: 1000, vat: 90 }]);
    expect(vatWithin(12_100, 21)).toBe(2_100);
  });

  it('takes back exactly what was asked, also with half cents', () => {
    const line = { quantity: 1, price: 0.5, vat: 9 };
    const back = { ...line, quantity: -1 };
    expect(vatPerRate([line])[0].vat).toBe(5);
    expect(vatPerRate([back])[0].vat).toBe(-5);
    expect(lineCents({ quantity: 1.5, price: 0.35 })).toBe(-lineCents({ quantity: -1.5, price: 0.35 }));
  });

  it('knows the quarters and when a return has to be in', () => {
    expect(quarterOf('2026-12-24')).toBe('2026-Q4');
    expect(quarterBefore('2026-Q1')).toBe('2025-Q4');
    expect(quarterName('2026-Q4')).toBe('October to December 2026');
    expect(deadlineOf('2026-Q4')).toBe('2027-01-31');
    expect(deadlineOf('2026-Q1')).toBe('2026-04-30');
  });

  it('writes nothing as nothing', () => {
    expect(money(-0)).toBe('€0.00');
    expect(money(-1250)).toBe('-€12.50');
  });

  it('reads the supplier and the amount from the name of a file', () => {
    const known = [{ id: '1', supplier: 'Papierhuis', date: '2026-01-01', cents: 1, vat: 21, account: '4600', file: { id: 'f', name: '', size: 0, type: '' }, booked: true }];
    expect(readName('papierhuis 18,40.pdf', known)).toEqual({ supplier: 'Papierhuis', cents: 1840, vat: 21, account: '4600' });
    expect(readName('IMG_2041.jpg', known)).toEqual({ supplier: '', cents: null, vat: 21, account: null });
  });
});

describe('the ledger app', () => {
  it('books everything the same on both sides', async () => {
    const { books } = await open();
    for (const { text, legs } of books.journal()) {
      const { debit, credit } = sidesOf(legs);
      expect(debit, text).toBe(credit);
    }
    expect(sum([...books.balances(null, today()).values()])).toBe(0);
    const known = new Set(ACCOUNTS.map(({ id }) => id));
    expect(books.journal().flatMap(({ legs }) => legs).filter(({ account }) => !known.has(account))).toEqual([]);
  });

  it('has on the customers what is still open on the invoices', async () => {
    const { books } = await open();
    expect(books.balances(null, today()).get('1300')).toBe(sum(books.standings().map((own) => own.open)));
  });

  it('types an invoice on the sheet, with the booking beside it', async () => {
    const { books, desk, host, fixture, press, text } = await open();
    await press('New invoice');
    const id = desk.place().id!;
    await press('Send');
    expect(text()).toContain('Choose a customer.');
    expect(text()).toContain('Add at least one line.');
    expect(desk.sending()).toBeNull();
    books.change(id, { customer: 'tandem', lines: [{ ...books.newLine(), text: 'Bell', account: '8000', quantity: 2, price: 10 }] });
    await fixture.whenStable();
    expect(host.querySelector('ox-ledger-sheet .total.number')!.textContent).toBe('€24.20');
    expect(host.querySelector('ox-ledger-entry')!.textContent).toContain('€4.20');
    await press('Send');
    expect(desk.sending()).toBe(id);
  });

  it('gives the next number when it is sent, and takes it back', async () => {
    const { books, desk, fixture, text } = await open('invoices', 'day');
    const [next, before] = [books.nextNumber(), books.journal().length];
    books.send('day', 'Signe Halvorsen');
    await fixture.whenStable();
    expect(books.standing('day')).toMatchObject({ status: 'open', open: 243_585, invoice: { number: next } });
    expect(books.journal().length).toBe(before + 1);
    expect(books.nextNumber()).not.toBe(next);
    expect(text()).toContain('Sent to Signe Halvorsen');
    desk.message()!.action!.run();
    expect(books.standing('day')!.status).toBe('draft');
    expect(books.nextNumber()).toBe(next);
  });

  it('goes to the next line with Enter in the price', async () => {
    const { host, fixture } = await open('invoices', 'day');
    const price = host.querySelector<HTMLInputElement>('input[aria-label="Price of line 3"]')!;
    price.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(host.querySelectorAll('ox-ledger-lines li').length).toBe(4);
    await vi.waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Description of line 4'));
  });

  it('keeps an invoice that was sent as it is', async () => {
    const { host } = await open('invoices', 'winter');
    expect(host.querySelectorAll('ox-ledger-sheet :is(input, textarea, p-select)').length).toBe(0);
    expect(host.querySelector('ox-ledger-sheet ox-qr-code svg')).not.toBeNull();
  });

  it('takes a part first and the rest later', async () => {
    const { books } = await open('invoices', 'cards');
    const { open: all } = books.standing('cards')!;
    books.pay('cards', 10_000, today());
    expect(books.standing('cards')).toMatchObject({ status: 'partly', open: all - 10_000 });
    books.pay('cards', all - 10_000, today());
    expect(books.standing('cards')).toMatchObject({ status: 'paid', open: 0 });
  });

  it('takes an invoice back with a credit note', async () => {
    const { books, desk } = await open('invoices', 'winter');
    books.credit('winter');
    const id = desk.place().id!;
    expect(books.standing(id)!.totals.total).toBe(-books.standing('winter')!.totals.total);
    expect(books.standing('winter')!.status).toBe('late');
    books.send(id, 'Kim de Groot');
    expect(books.standing('winter')).toMatchObject({ status: 'credited', open: 0 });
    expect(books.standing(id)!.status).toBe('credit');
  });

  it('adds a customer to the invoice you are typing', async () => {
    const { books, desk, fixture } = await open();
    const id = books.add();
    desk.meeting.set(id);
    await fixture.whenStable();
    const type = (field: string, value: string) => {
      const own = document.querySelector<HTMLInputElement>(`#ledger-new-${field}`)!;
      own.value = value;
      own.dispatchEvent(new Event('input'));
    };
    type('name', 'Lighthouse');
    type('email', 'ada@lighthouse.example');
    await fixture.whenStable();
    document.querySelector('#ledger-customer')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(books.standing(id)!.customer).toMatchObject({ name: 'Lighthouse', person: 'Lighthouse', email: 'ada@lighthouse.example' });
    expect(desk.meeting()).toBeNull();
  });

  it('finds an invoice and opens it from its row', async () => {
    const { desk, host, fixture } = await open();
    desk.query.set('winter show');
    await fixture.whenStable();
    const rows = host.querySelectorAll<HTMLElement>('tr.row');
    expect(rows.length).toBe(1);
    rows[0].querySelector<HTMLElement>('.open')!.click();
    expect(desk.place()).toEqual({ page: 'invoices', id: 'show' });
  });

  it('takes receipts that are dropped anywhere on the page, and books them', async () => {
    const { books, desk, drop, press, fixture } = await open('receipts');
    const before = books.waiting();
    await drop('ox-ledger-receipt', new File(['x'], 'trains 12.30.pdf', { type: 'application/pdf' }), new File(['x'], 'notes.txt', { type: 'text/plain' }));
    expect(books.waiting()).toBe(before + 1);
    const { id } = desk.place();
    expect(books.receipt(id)).toMatchObject({ supplier: 'Trains', cents: 1230, vat: 9, account: '4000', booked: false });
    await press('Book it');
    expect(books.receipt(id)!.booked).toBe(true);
    expect(books.balances(null, today()).get('1600')).toBe(-(8_712 + 1_230));
    expect(books.receipt(desk.place().id)!.booked).toBe(false);
    await fixture.whenStable();
  });

  it('puts files with a draft, and leaves those of a sent invoice alone', async () => {
    const { books, drop, go, host } = await open('invoices', 'day');
    await drop('ox-ledger-invoice-side ox-file-drop > *', new File(['x'], 'slides.pdf', { type: 'application/pdf' }));
    expect(books.standing('day')!.invoice.files.map(({ name }) => name)).toEqual(['slides.pdf']);
    await go('invoices', 'winter');
    expect(host.querySelector('ox-ledger-invoice-side ox-file-drop')).toBeNull();
  });

  it('finds out what the lines of the bank are for', async () => {
    const { books, press, text } = await open('bank');
    const guess = (name: string) => books.suggest(books.unmatched().find((own) => own.name === name)!);
    expect(guess('Museum Veerhaven')).toMatchObject({ match: { kind: 'invoice', id: 'show' }, sure: true });
    expect(guess('J. van Rijn')).toMatchObject({ match: { kind: 'invoice', id: 'care' }, sure: false });
    expect(guess('Papierhuis')).toMatchObject({ match: { kind: 'receipt', id: 'paper' }, sure: true });
    expect(guess('Bank')).toMatchObject({ match: { kind: 'account', id: '4400' }, sure: true });
    expect(guess('Bookshop Perron')).toBeNull();
    await press('Match the 3 that are sure');
    expect(books.unmatched().map(({ name }) => name)).toEqual(['J. van Rijn', 'Bookshop Perron']);
    expect(books.standing('show')!.status).toBe('paid');
    expect(text()).toContain('3 lines matched');
  });

  it('shows what you have and where it comes from, the same amount', async () => {
    const { host } = await open('books', 'result');
    const [have, from] = [...host.querySelectorAll('ox-ledger-result tfoot .number')].map((own) => own.textContent);
    expect(have).toBe(from);
  });

  it('ends an account with its balance', async () => {
    const { host, books, go } = await open('books', '1000');
    const [now, last] = [host.querySelector('ox-ledger-account header .number')!, host.querySelector('ox-ledger-account tbody td:last-child')!];
    expect(now.textContent).toBe(money(books.balances(null, today()).get('1000')!));
    expect(last.textContent).toBe(now.textContent);
    await go('books', '4500');
    expect(host.textContent).toContain('Nothing on this account');
  });

  it('books by hand only what is the same on both sides', async () => {
    const { desk, books, fixture, text } = await open('books');
    desk.booking.set(true);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(By.directive(EntryDialog)).componentInstance as unknown as { draft: { update(change: (own: object) => object): void }; ready(): boolean; state(): string; change(at: number, change: object): void; save(): void };
    dialog.draft.update((own) => ({ ...own, text: 'Laptop is worth less' }));
    dialog.change(0, { account: '4100' });
    dialog.change(0, { debit: 120 });
    expect(dialog.state()).toBe('€120.00 is missing on the credit side');
    expect(dialog.ready()).toBe(false);
    dialog.change(1, { account: '0100' });
    expect(dialog.ready()).toBe(true);
    dialog.save();
    expect(books.manual().at(-1)!.legs).toEqual([{ account: '4100', debit: 12_000, credit: 0 }, { account: '0100', debit: 0, credit: 12_000 }]);
    await fixture.whenStable();
    expect(text()).toContain('Laptop is worth less is booked');
  });

  it('fills in the VAT return from the papers, the same as the accounts say', async () => {
    const { books, host } = await open('vat');
    const quarter = quarterOf(today());
    const own = books.vat(quarter);
    const days = [`${quarter.slice(0, 4)}-${String(Number(quarter.slice(6)) * 3 - 2).padStart(2, '0')}-01`, dayFromNow(100)] as const;
    const within = books.balances(...days);
    expect(own.owed).toBe(-(within.get('1500') ?? 0));
    expect(own.claimed).toBe(within.get('1520') ?? 0);
    expect(host.textContent).toContain('To pay');
  });

  it('counts what was booked by hand on the VAT accounts', () => {
    const legs = [{ account: '1500', debit: 0, credit: 500 }, { account: '1000', debit: 500, credit: 0 }];
    expect(returnOf('2026-Q1', [], [], [{ id: 'a', date: '2026-02-01', text: '', legs }])).toMatchObject({ owed: 500, claimed: 0, byHand: 500 });
  });

  it('goes to a page with two keys and searches with one', async () => {
    const { desk, fixture } = await open();
    const key = (name: string) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    key('g');
    key('b');
    expect(desk.place().page).toBe('bank');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }));
    expect(desk.searching()).toBe(true);
    desk.searching.set(false);
    await fixture.whenStable();
  });
});
