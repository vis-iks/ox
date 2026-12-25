import { VAT_DUE } from './accounts';
import type { BankLine, Customer, Entry, Filed, Invoice, Line, Match, Receipt } from './model';
import { totalsOf } from './sums';
import { returnOf } from './vat';
import { addDays, dayFromNow, deadlineOf, monthOf, quarterBefore, quarterOf, today } from './words';

/** Who sends the invoices. The bank does not exist. */
export const ME = { name: 'Studio Linden', street: 'Kanaalweg 18', town: '3533 HB Utrecht', email: 'hello@studiolinden.example', iban: 'NL40OXEX0123456789', vatId: 'NL001234567B01' };

export const CUSTOMERS: readonly Customer[] = [
  { id: 'zonneveld', name: 'Bakery Zonneveld', person: 'Vera Zonneveld', email: 'vera@zonneveld.example', street: 'Molenstraat 4', town: '3511 AB Utrecht', days: 14 },
  { id: 'veerhaven', name: 'Museum Veerhaven', person: 'Tariq Aydin', email: 'accounts@veerhaven.example', street: 'Kade 210', town: '3016 CK Rotterdam', days: 30 },
  { id: 'tandem', name: 'Tandem Bikes', person: 'Joost van Rijn', email: 'joost@tandem.example', street: 'Fietspad 77', town: '3524 KL Utrecht', days: 14 },
  { id: 'fjord', name: 'Fjord and Pine', person: 'Signe Halvorsen', email: 'signe@fjordpine.example', street: 'Houthaven 9', town: '1014 ZB Amsterdam', days: 14 },
  { id: 'elsweide', name: 'Garden centre Elsweide', person: 'Kim de Groot', email: 'office@elsweide.example', street: 'Buitenweg 31', town: '3981 EC Bunnik', days: 14 },
  { id: 'meander', name: 'Physio Meander', person: 'Lotte Bos', email: 'lotte@meander.example', street: 'Rivierlaan 12', town: '3703 CD Zeist', days: 14 },
];

/** What you sell more often: typing a few letters of it fills in the rest. */
export const PRODUCTS: readonly Pick<Line, 'text' | 'price' | 'vat' | 'account'>[] = [
  { text: 'Design, per hour', price: 85, vat: 21, account: '8000' },
  { text: 'Illustration', price: 240, vat: 21, account: '8000' },
  { text: 'Care of the website, per month', price: 65, vat: 21, account: '8000' },
  { text: 'Workshop, per day', price: 950, vat: 21, account: '8010' },
  { text: 'Train journey', price: 18.4, vat: 9, account: '8100' },
  { text: 'Printed handouts', price: 1.95, vat: 21, account: '8100' },
  { text: 'Proof print', price: 24.5, vat: 21, account: '8100' },
];

let made = 0;
const line = (at: number, quantity: number, more: Partial<Line> = {}): Line => ({ id: `line-${++made}`, quantity, ...PRODUCTS[at], ...more });
const [HOURS, DRAWING, CARE, WORKSHOP, TRAIN, HANDOUTS, PROOF] = PRODUCTS.map((_, at) => at);

const numbers = new Map<string, number>();
const numberFor = (date: string): string => {
  const year = date.slice(0, 4);
  numbers.set(year, (numbers.get(year) ?? 0) + 1);
  return `${year}-${String(numbers.get(year)).padStart(4, '0')}`;
};
const invoice = (id: string, ago: number, customer: string, about: string, lines: readonly Line[], more: Partial<Invoice> = {}): Invoice => {
  const date = dayFromNow(-ago);
  const { days, person } = CUSTOMERS.find((own) => own.id === customer)!;
  const log = more.number === null ? [] : [{ at: `${date}T09:40`, text: `Sent to ${person}` }];
  return { id, number: more.number === null ? null : numberFor(date), customer, about, date, days, lines, note: '', files: [], log, ...more };
};

export const INVOICES: readonly Invoice[] = [
  invoice('menu', 238, 'zonneveld', 'New menu and bags', [line(HOURS, 32), line(DRAWING, 3), line(PROOF, 2)]),
  invoice('summer', 212, 'veerhaven', 'Posters for the summer show', [line(HOURS, 26), line(PROOF, 4)]),
  invoice('site-1', 190, 'tandem', 'New website, first half', [line(HOURS, 48)]),
  invoice('labels', 165, 'zonneveld', 'Labels for summer jam', [line(HOURS, 9), line(DRAWING, 2)]),
  invoice('brand', 150, 'fjord', 'Finding the brand together', [line(WORKSHOP, 2), line(TRAIN, 4), line(HANDOUTS, 18)]),
  invoice('signs', 131, 'elsweide', 'Signs for the greenhouse', [line(HOURS, 22), line(PROOF, 3)]),
  invoice('site-2', 118, 'tandem', 'New website, second half', [line(HOURS, 56), line(CARE, 1)]),
  invoice('folder', 96, 'meander', 'Folder with exercises', [line(HOURS, 14), line(DRAWING, 8)]),
  invoice('catalogue', 82, 'veerhaven', 'Catalogue, 64 pages', [line(HOURS, 61), line(PROOF, 2)]),
  invoice('boxes', 64, 'zonneveld', 'Boxes for December', [line(HOURS, 18), line(DRAWING, 2)]),
  invoice('photos', 47, 'fjord', 'Pictures for the shop', [line(HOURS, 24), line(TRAIN, 2)]),
  invoice('winter', 41, 'elsweide', 'Winter campaign', [line(HOURS, 19), line(DRAWING, 1)], { log: [{ at: `${dayFromNow(-41)}T09:40`, text: 'Sent to Kim de Groot' }, { at: `${dayFromNow(-20)}T08:55`, text: 'Kim de Groot was reminded' }] }),
  invoice('show', 20, 'veerhaven', 'Posters for the winter show', [line(HOURS, 28), line(PROOF, 4)]),
  invoice('care', 12, 'tandem', 'Care of the website', [line(CARE, 3), line(HOURS, 4)]),
  invoice('cards', 5, 'meander', 'Appointment cards', [line(HOURS, 6), line(PROOF, 1)]),
  invoice('day', 0, 'fjord', 'Workshop for the new team', [line(WORKSHOP, 2), line(TRAIN, 4), line(HANDOUTS, 24)], { number: null, note: 'Thank you for having us. The slides are in the mail.' }),
];

const paper = (name: string, size: number) => ({ id: `file-${++made}`, name, size, type: name.endsWith('pdf') ? 'application/pdf' : 'image/jpeg' });
const receipt = (id: string, date: string, supplier: string, cents: number, vat: number, account: string | null, file: string, booked = true): Receipt => ({ id, date, supplier, cents, vat, account, file: paper(file, 38_000 + cents * 7), booked });
/** The first of this month and of the seven before it. */
const MONTHS = [7, 6, 5, 4, 3, 2, 1, 0].map((back) => `${monthOf(today(), -back)}-01`);
export const RECEIPTS: readonly Receipt[] = [
  ...MONTHS.flatMap((day) => [
    receipt(`rent-${day}`, day, 'Kade 14 Workspaces', 54_450, 21, '4100', 'rent.pdf'),
    receipt(`tools-${day}`, day, 'Pixelwerf', 5_929, 21, '4200', 'pixelwerf.pdf'),
    receipt(`phone-${day}`, day, 'Norder Telecom', 3_950, 21, '4200', 'phone.pdf'),
  ]),
  receipt('lens', dayFromNow(-176), 'Camera Kompas', 68_900, 21, '4100', 'lens.pdf'),
  receipt('train-1', dayFromNow(-151), 'Trains', 7_360, 9, '4000', 'train-amsterdam.pdf'),
  receipt('ines', dayFromNow(-84), 'Ines Carvalho', 145_200, 21, '4300', 'ines-catalogue.pdf'),
  receipt('print', dayFromNow(-78), 'Drukkerij Vos', 31_840, 21, '4600', 'proofs.pdf'),
  receipt('train-2', dayFromNow(-46), 'Trains', 3_680, 9, '4000', 'train.pdf'),
  receipt('paper', dayFromNow(-9), 'Papierhuis', 8_712, 21, '4600', 'paper.pdf'),
  receipt('lunch', dayFromNow(-3), 'Café Lente', 4_260, 9, '4500', 'lunch.jpg', false),
  receipt('stand', dayFromNow(-1), 'Papierhuis', 6_490, 21, null, 'drawing-board.jpg', false),
].filter(({ date }) => date <= today()).sort((a, b) => b.date.localeCompare(a.date));

/** After how many days the invoices were paid; the others are still open. */
const PAID: Readonly<Record<string, number>> = { menu: 12, summer: 28, 'site-1': 15, labels: 9, brand: 20, signs: 33, 'site-2': 14, folder: 17, catalogue: 30, boxes: 8 };
const bank = (date: string, name: string, text: string, cents: number, match: Match | null): BankLine => ({ id: `bank-${++made}`, date, name, text, cents, match });
const customer = (id: string | null) => CUSTOMERS.find((own) => own.id === id)!.name;
const find = (id: string) => INVOICES.find((own) => own.id === id)!;
const total = (id: string) => totalsOf(find(id).lines).total;

/** The quarters whose return had to be in by now. */
const quarters: string[] = [];
for (let quarter = quarterBefore(quarterOf(today())); deadlineOf(quarter) >= MONTHS[0]; quarter = quarterBefore(quarter)) if (deadlineOf(quarter) < today()) quarters.push(quarter);
export const FILED: readonly Filed[] = quarters.map((quarter) => {
  const { owed, claimed } = returnOf(quarter, INVOICES, RECEIPTS);
  return { quarter, owed, claimed, at: addDays(deadlineOf(quarter), -6) };
});

export const BANK_LINES: readonly BankLine[] = [
  ...INVOICES.filter(({ id }) => PAID[id]).map((own) => bank(addDays(own.date, PAID[own.id]), customer(own.customer), `Invoice ${own.number}`, total(own.id), { kind: 'invoice', id: own.id })),
  bank(dayFromNow(-30), customer('fjord'), `First half of ${find('photos').number}`, 100_000, { kind: 'invoice', id: 'photos' }),
  ...RECEIPTS.filter(({ id, date, booked }) => booked && id !== 'paper' && addDays(date, 2) <= today()).map((own) => bank(addDays(own.date, 2), own.supplier, own.file.name.replace(/\.\w+$/, ''), -own.cents!, { kind: 'receipt', id: own.id })),
  ...FILED.filter(({ owed, claimed }) => owed !== claimed).map(({ quarter, owed, claimed, at }) => bank(at, 'Tax office', `VAT ${quarter}`, claimed - owed, { kind: 'account', id: VAT_DUE })),
  ...MONTHS.slice(0, -1).flatMap((day) => [bank(addDays(day, 24), 'Own account', 'For this month', -190_000, { kind: 'account', id: '0550' }), bank(addDays(day, 27), 'Bank', 'Business account', -1_250, { kind: 'account', id: '4400' })]),
  // Nobody has said yet what these are for.
  bank(dayFromNow(-2), 'Museum Veerhaven', `Inv ${find('show').number} winter show`, total('show'), null),
  bank(dayFromNow(-2), 'J. van Rijn', 'website', total('care'), null),
  bank(dayFromNow(-5), 'Papierhuis', 'order 88213', -8_712, null),
  bank(dayFromNow(-6), 'Bank', 'Business account', -1_250, null),
  bank(dayFromNow(-8), 'Bookshop Perron', 'Card 1147', -6_495, null),
].filter(({ date }) => date <= today()).sort((a, b) => b.date.localeCompare(a.date));

/** What you typed in the books yourself. */
export const ENTRIES: readonly Entry[] = [
  { id: 'start', date: MONTHS[0], text: 'What there was at the start', legs: [{ account: '1000', debit: 640_000, credit: 0 }, { account: '0100', debit: 320_000, credit: 0 }, { account: '0500', debit: 0, credit: 960_000 }] },
];
