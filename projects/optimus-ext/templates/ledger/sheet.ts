import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxQrCode } from 'optimus-ext/qr-code';
import { Books, type Standing } from './books';
import { ME } from './data';
import { Desk } from './desk';
import { LOOK, QUIET } from './look';
import { SheetLines } from './sheet-lines';
import { addDays, isoDay, longDay, money, spaced, toDate } from './words';

const TERMS = [0, 7, 14, 30, 60].map((days) => ({ days, label: days ? `${days} days` : 'At once' }));

/** An invoice as the customer gets it. While it is a draft, everything on it can be typed over where it stands. */
@Component({
  selector: 'ox-ledger-sheet',
  imports: [DatePicker, FormsModule, InputText, OxQrCode, Select, SheetLines, Textarea],
  template: `
    @let own = standing().invoice;
    @let to = standing().customer;
    <header>
      <div class="brand"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c4 3 7 6.500 7 10.500a7 7 0 0 1-6 6.900V22h-2v-2.600a7 7 0 0 1-6-6.900C5 8.500 8 5 12 2Z" /></svg><span class="strong">{{ me.name }}</span></div>
      <address class="small muted end">{{ me.street }}<br />{{ me.town }}<br />{{ me.email }}</address>
    </header>
    <div class="parts">
      <div class="to">
        <p class="small muted">{{ own.credits ? 'Credit note for' : 'Invoice for' }}</p>
        @if (writing()) {
          <p-select class="pull strong" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" placeholder="Choose a customer" ariaLabel="Customer" [filter]="customers().length > 7" [options]="$any(customers())" [invalid]="tried() && !own.customer" [ngModel]="own.customer" (ngModelChange)="choose($event)">
            <ng-template #footer><button type="button" class="new link small" (click)="desk.meeting.set(own.id)"><i class="pi pi-plus" aria-hidden="true"></i> Somebody new</button></ng-template>
          </p-select>
        } @else { <p class="strong">{{ to?.name ?? 'Nobody yet' }}</p> }
        @if (to) { <address class="muted">{{ to.person }}<br />{{ to.street }}<br />{{ to.town }}</address> }
      </div>
      <dl>
        <dt>Number</dt><dd class="number">{{ own.number ?? 'Follows when you send it' }}</dd>
        <dt><label [attr.for]="writing() ? 'ledger-date' : null">Date</label></dt>
        <dd>@if (writing()) { <p-datepicker class="pull" inputId="ledger-date" size="small" fluid appendTo="body" dateFormat="d MM yy" [ngModel]="date()" (ngModelChange)="set({ date: day($event) })" /> } @else { {{ long(own.date) }} }</dd>
        @if (!own.credits) {
          <dt><label [attr.for]="writing() ? 'ledger-days' : null">To be paid</label></dt>
          <dd>@if (writing()) { <p-select class="pull" inputId="ledger-days" size="small" fluid appendTo="body" optionLabel="label" optionValue="days" [options]="terms" [ngModel]="own.days" (ngModelChange)="set({ days: $event })" /> } @else { {{ due() }} }</dd>
        }
      </dl>
    </div>
    @if (writing()) { <input class="pull about" pInputText fluid aria-label="Subject" placeholder="What is it about" [ngModel]="own.about" (ngModelChange)="set({ about: $event })" /> }
    @else if (own.about) { <h2 class="about">{{ own.about }}</h2> }
    <ox-ledger-lines [invoice]="own" [writing]="writing()" [tried]="tried()" />
    <div class="foot">
      <div class="note">
        @if (writing()) { <textarea class="pull" pTextarea pSize="small" fluid autoResize rows="3" aria-label="A few words under the lines" placeholder="A few words for the customer" [ngModel]="own.note" (ngModelChange)="set({ note: $event })"></textarea> }
        @else if (own.note) { <p class="words">{{ own.note }}</p> }
      </div>
      <dl class="sums" aria-live="polite">
        @let sums = standing().totals;
        <dt>Without VAT</dt><dd class="number">{{ euros(sums.net) }}</dd>
        @for (part of sums.vat; track part.rate) { <dt>{{ part.rate }}% VAT over {{ euros(part.base) }}</dt><dd class="number">{{ euros(part.vat) }}</dd> }
        <dt class="total">Total</dt><dd class="total number">{{ euros(sums.total) }}</dd>
      </dl>
    </div>
    <footer class="small">
      @if (own.credits) { <p class="muted">You get this amount back, or it goes off what is still open.</p> }
      @else {
        @if (code(); as text) { <ox-qr-code size="5.5rem" [quietZone]="2" label="Code to pay this invoice with your bank's app" [value]="text" /> }
        <p class="muted">Please pay {{ euros(standing().open || sums.total) }} before {{ due() }}<br />to <span class="number">{{ iban }}</span>, {{ me.name }}@if (own.number) {, with <span class="number">{{ own.number }}</span>}.@if (code()) {<br />Or read the code with the app of your bank.}</p>
      }
      <p class="muted vat">VAT number {{ me.vatId }}</p>
    </footer>
  `,
  styles: [LOOK, QUIET, `
    :host { container: sheet / inline-size; display: block; box-sizing: border-box; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: 0 1px 2px rgb(0 0 0 / 5%), 0 8px 24px rgb(0 0 0 / 6%); color: var(--p-text-color); --edge: 3rem; padding: var(--edge); }
    header, .parts, .foot, footer { display: flex; gap: 1.5rem; justify-content: space-between; }
    address { font-style: normal; line-height: 1.5; }
    .brand { display: flex; align-items: center; gap: 0.625rem; font-size: 1.125rem; }
    .brand svg { width: 1.75rem; height: 1.75rem; fill: var(--p-primary-color); }
    .parts { margin-top: 2.5rem; }
    .to { flex: 1 1 14rem; max-width: 20rem; min-width: 0; line-height: 1.5; }
    dl { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0.25rem 1.5rem; align-content: start; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .parts dl { flex: 0 1 19rem; min-width: 0; line-height: 1.75; }
    /* A field sticks out, so that its words stand where they do on the paper. */
    .pull { margin-inline-start: calc(-0.75rem - 1px); }
    p-select.pull, p-datepicker.pull { display: flex; }
    :is(dd, .to, .note) > .pull { margin-inline-start: calc(-0.625rem - 1px); }
    .to > .pull { font-weight: 600; }
    .about { margin-block: 1.75rem 1rem; }
    input.about { width: calc(100% + 1.5rem); font-size: 1.25rem; font-weight: 600; }
    .foot { margin-top: 1.25rem; }
    .note { flex: 1 1 14rem; min-width: 0; max-width: 24rem; }
    .words { white-space: pre-line; }
    .sums { flex: none; text-align: end; }
    .sums dt { text-align: start; }
    .total { margin-top: 0.375rem; padding-top: 0.625rem; border-top: 1px solid var(--p-content-border-color); color: var(--p-text-color); font-size: 1.125rem; font-weight: 600; }
    dt.total { margin-inline-end: -1.5rem; }
    footer { align-items: center; justify-content: flex-start; margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--p-content-border-color); line-height: 1.5; }
    .vat { margin-inline-start: auto; text-align: end; white-space: nowrap; }
    .new { display: flex; align-items: center; gap: 0.5rem; width: 100%; padding: 0.625rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .brand { flex: none; }
    address { min-width: 0; overflow-wrap: anywhere; }
    .brand svg { flex: none; }
    @container (max-width: 72rem) { :host { --edge: 2rem; } }
    @container (max-width: 48rem) { :host { --edge: 1.25rem; } }
    @media print { :host { border: 0; box-shadow: none; --edge: 0.5rem; } }
    @container sheet (max-width: 40rem) { footer { flex-wrap: wrap; } .vat { flex-basis: 100%; } }
    @container sheet (max-width: 34rem) {
      .parts, .foot { flex-direction: column; gap: 1.25rem; }
      .parts { margin-top: 1.5rem; }
      header { flex-wrap: wrap; gap: 0.75rem 1.5rem; }
      header > address { text-align: start; }
      .to, .parts dl, .note { flex: none; width: 100%; max-width: none; }
      .vat { margin: 0; }
    }
  `],
})
export class Sheet {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  readonly standing = input.required<Standing>();
  readonly writing = input(false);
  readonly tried = input(false);
  protected readonly me = ME;
  protected readonly iban = spaced(ME.iban);
  protected readonly terms = TERMS;
  protected readonly customers = computed(() => [...this.books.customers()].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly date = computed(() => toDate(this.standing().invoice.date));
  protected readonly due = computed(() => longDay(addDays(this.standing().invoice.date, this.standing().invoice.days)));
  /** What the app of a bank reads from the code to fill in the payment (the European QR code for a transfer). */
  protected readonly code = computed(() => {
    const { invoice, open } = this.standing();
    return open > 0 ? ['BCD', '002', '1', 'SCT', '', ME.name, ME.iban, `EUR${(open / 100).toFixed(2)}`, '', '', `Invoice ${invoice.number}`].join('\n') : null;
  });
  protected readonly long = longDay;
  protected readonly euros = money;
  protected readonly day = (date: Date | null): string => (date ? isoDay(date) : this.standing().invoice.date);

  protected set(change: Partial<Standing['invoice']>): void {
    this.books.change(this.standing().invoice.id, change);
  }
  protected choose(customer: string): void {
    this.set({ customer, days: this.books.customers().find(({ id }) => id === customer)?.days ?? 14 });
  }
}
