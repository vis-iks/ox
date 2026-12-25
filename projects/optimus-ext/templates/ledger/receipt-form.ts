import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { RATES, named } from './accounts';
import { Books } from './books';
import { receiptEntry } from './entries';
import { EntryView } from './entry-view';
import { LOOK } from './look';
import type { Receipt } from './model';
import { ReceiptPaper } from './receipt-paper';
import { isoDay, longDay, money, toDate } from './words';

/** A receipt next to what you say about it: from whom, how much, and what kind of cost it is. */
@Component({
  selector: 'ox-ledger-receipt',
  imports: [Button, DatePicker, EntryView, FormsModule, InputNumber, InputText, ReceiptPaper, Select, SelectButton],
  template: `
    @let own = receipt();
    <div class="parts">
      <ox-ledger-paper [receipt]="own" />
      <div class="stack">
        <div class="line"><h2 class="grow cut">{{ own.supplier || 'A new receipt' }}</h2><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete the receipt" title="Delete the receipt" (onClick)="books.removeReceipt(own.id)" /></div>
        @if (own.booked) {
          <p class="muted">{{ paid() }}</p>
        } @else {
          <form class="stack" (ngSubmit)="book()">
            <div class="field"><label for="ledger-supplier">From</label><input pInputText fluid id="ledger-supplier" name="supplier" autocomplete="off" [ngModel]="own.supplier" (ngModelChange)="set({ supplier: $event })" (change)="know()" /></div>
            <div class="two">
              <div class="field"><label for="ledger-amount">Amount, with VAT</label><p-inputnumber inputId="ledger-amount" name="amount" fluid mode="currency" currency="EUR" locale="en" [ngModel]="own.cents === null ? null : own.cents / 100" (ngModelChange)="set({ cents: $event === null ? null : toCents($event) })" /></div>
              <div class="field"><label for="ledger-day">Date</label><p-datepicker inputId="ledger-day" name="date" fluid appendTo="body" dateFormat="d MM yy" [ngModel]="date()" (ngModelChange)="$event && set({ date: iso($event) })" /></div>
            </div>
            <div class="field"><label for="ledger-cost">What kind of cost</label><p-select inputId="ledger-cost" name="account" fluid appendTo="body" optionLabel="label" optionValue="id" placeholder="Choose" [options]="$any(costs)" [ngModel]="own.account" (ngModelChange)="set({ account: $event })" /></div>
            <div class="field"><span class="small label" id="ledger-rate">VAT in it</span><p-selectbutton name="vat" ariaLabelledBy="ledger-rate" optionLabel="label" optionValue="rate" [allowEmpty]="false" [options]="rates" [ngModel]="own.vat" (ngModelChange)="set({ vat: $event })" /></div>
            <p-button type="submit" icon="pi pi-check" label="Book it" [disabled]="!ready()" />
          </form>
        }
        <div class="entry"><ox-ledger-entry [entry]="entry()" /></div>
        @if (own.booked) { <p-button class="change" size="small" severity="secondary" [outlined]="true" icon="pi pi-pencil" label="Change it" (onClick)="set({ booked: false })" /> }
      </div>
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; container-type: inline-size; }
    .parts { display: grid; grid-template-columns: minmax(0, 20rem) minmax(0, 26rem); justify-content: center; align-items: start; gap: 2rem 2.5rem; padding-block: 0.5rem 2rem; }
    .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .label { font-weight: 500; }
    .entry { padding: 0.875rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .change { justify-self: start; }
    @container (max-width: 44rem) { .parts { grid-template-columns: minmax(0, 26rem); } }
  `],
})
export class ReceiptForm {
  protected readonly books = inject(Books);
  readonly receipt = input.required<Receipt>();
  protected readonly costs = [...named('cost'), ...named('have').slice(0, 1)];
  protected readonly rates = RATES;
  protected readonly iso = isoDay;
  protected readonly toCents = (euros: number): number => Math.round(euros * 100);
  protected readonly date = computed(() => toDate(this.receipt().date));
  protected readonly entry = computed(() => receiptEntry(this.receipt()));
  protected readonly ready = computed(() => !!this.receipt().supplier.trim() && !!this.receipt().cents && !!this.receipt().account);
  protected readonly paid = computed(() => {
    const open = this.books.unpaid(this.receipt());
    const line = this.books.bank().find(({ match }) => match?.id === this.receipt().id);
    return open > 0 ? `${money(open)} still has to be paid.` : line ? `Paid on ${longDay(line.date)}.` : 'Paid.';
  });

  protected set(change: Partial<Receipt>): void {
    this.books.changeReceipt(this.receipt().id, change);
  }
  /** Somebody you bought from before: most likely the same kind of cost. */
  protected know(): void {
    const { id, supplier, account } = this.receipt();
    const before = this.books.receipts().find((own) => own.id !== id && own.account && own.supplier.toLowerCase() === supplier.trim().toLowerCase());
    if (before && !account) this.set({ supplier: before.supplier, account: before.account, vat: before.vat });
  }
  protected book(): void {
    if (this.ready()) this.books.book(this.receipt().id);
  }
}
