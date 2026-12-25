import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';
import { count, daysOf, deadlineOf, longDay, money, quarterBefore, quarterName, quarterOf, today } from './words';

/** The VAT return of a quarter, filled in from the invoices and receipts. */
@Component({
  selector: 'ox-ledger-vat',
  imports: [Button, FormsModule, Message, Select],
  template: `
    @let own = vat();
    <div class="line wrap">
      <p-select appendTo="body" optionLabel="label" optionValue="value" ariaLabel="Quarter" [options]="$any(quarters)" [ngModel]="quarter()" (ngModelChange)="desk.show('vat', $event)" />
      @if (over() && !filed()) { <p-button class="do" icon="pi pi-send" label="Send the return in" [disabled]="!!books.waiting()" (onClick)="books.file(quarter())" /> }
    </div>
    @if (filed(); as done) { <p-message severity="success" icon="pi pi-check-circle">Sent in on {{ long(done.at) }}. {{ money(done.owed - done.claimed) }} was asked for.</p-message> }
    @else if (over()) {
      <p-message [severity]="late() ? 'error' : 'warn'" icon="pi pi-clock">{{ late() ? 'This had to be in' : 'This has to be in' }} before {{ long(deadline()) }}.@if (books.waiting()) { There {{ books.waiting() === 1 ? 'is 1 receipt' : 'are ' + books.waiting() + ' receipts' }} to book first.}</p-message>
    } @else { <p-message severity="secondary" icon="pi pi-info-circle">This quarter still runs until {{ long(last()) }}. These are the amounts so far.</p-message> }
    <section class="box" aria-label="The return">
      <table>
        <thead><tr><th scope="col">What you sold</th><th scope="col" class="end">Without VAT</th><th scope="col" class="end">VAT</th></tr></thead>
        <tbody>
          @for (part of own.sales; track part.rate) { <tr><td>{{ part.rate ? 'With ' + part.rate + '% VAT' : 'Without VAT' }}</td><td class="end number">{{ money(part.base) }}</td><td class="end number">{{ money(part.vat) }}</td></tr> }
          @if (own.byHand) { <tr><td colspan="2">Booked by hand</td><td class="end number">{{ money(own.byHand) }}</td></tr> }
          <tr class="strong"><td colspan="2">You owe</td><td class="end number">{{ money(own.owed) }}</td></tr>
          <tr><td colspan="2"><button type="button" class="link" (click)="desk.show('receipts')">In what you bought</button></td><td class="end number">{{ money(-own.claimed) }}</td></tr>
        </tbody>
        <tfoot><tr><td colspan="2">{{ toPay() < 0 ? 'You get back' : 'To pay' }}</td><td class="end number">{{ money(abs(toPay())) }}</td></tr></tfoot>
      </table>
    </section>
    <p class="small muted">From {{ countOf(own.invoices, 'invoice') }} and {{ countOf(own.receipts, 'receipt') }} with a date in {{ name() }}.</p>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; max-width: 44rem; margin-inline: auto; padding-bottom: 2rem; }
    .do { margin-inline-start: auto; }
    table { width: 100%; border-collapse: collapse; }
    :is(th, td) { padding: 0.625rem 1rem; }
    th { color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 500; text-align: start; }
    th.end { text-align: end; }
    td { border-top: 1px solid var(--p-content-border-color); }
    tfoot td { padding-block: 0.875rem; background: var(--p-content-hover-background); font-size: 1.125rem; font-weight: 600; }
  `],
})
export class VatPage {
  protected readonly desk = inject(Desk);
  protected readonly books = inject(Books);
  /** This quarter and the three before it. */
  protected readonly quarters = [0, 1, 2, 3].map((back) => Array.from({ length: back }).reduce<string>((own) => quarterBefore(own), quarterOf(today()))).map((value) => ({ value, label: quarterName(value) }));
  /** The one you picked, else the oldest that still has to go in, else the one that runs. */
  protected readonly quarter = computed(() => this.desk.place().id ?? [...this.quarters].reverse().find(({ value }) => this.isOver(value) && !this.filedOf(value) && this.books.vat(value).invoices)?.value ?? this.quarters[0].value);
  protected readonly vat = computed(() => this.books.vat(this.quarter()));
  protected readonly toPay = computed(() => this.vat().owed - this.vat().claimed);
  protected readonly filed = computed(() => this.filedOf(this.quarter()));
  protected readonly last = computed(() => daysOf(this.quarter())[1]);
  protected readonly deadline = computed(() => deadlineOf(this.quarter()));
  protected readonly over = computed(() => this.isOver(this.quarter()));
  protected readonly late = computed(() => this.deadline() < today());
  protected readonly name = computed(() => quarterName(this.quarter()));
  protected readonly money = money;
  protected readonly long = longDay;
  protected readonly abs = Math.abs;
  protected readonly countOf = count;

  private isOver(quarter: string): boolean {
    return daysOf(quarter)[1] < today();
  }
  private filedOf(quarter: string) {
    return this.books.filed().find((own) => own.quarter === quarter);
  }
}
