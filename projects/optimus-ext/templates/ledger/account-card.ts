import { Component, computed, inject, input } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { accountName, accountOf, isLeft } from './accounts';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Entry } from './model';
import { money, shortDay } from './words';

/** One account: every booking on it, and what was on it after each. */
@Component({
  selector: 'ox-ledger-account',
  imports: [OxEmptyState],
  template: `
    <section class="box" [attr.aria-label]="name()">
      <header><h2 class="grow">{{ name() }}</h2><span class="number strong">{{ euros(now()) }}</span></header>
      @if (rows().length || before()) {
        <table>
          <thead><tr><th scope="col">Date</th><th scope="col" class="what">Booking</th><th scope="col" class="end side">Debit</th><th scope="col" class="end side">Credit</th><th scope="col" class="end">Balance</th></tr></thead>
          <tbody>
            @for (row of rows(); track row.key) {
              <tr><td class="muted number">{{ day(row.entry.date) }}</td>
                <td class="what">@if (row.entry.from; as from) { <button type="button" class="link" (click)="open(row.entry)">{{ row.entry.text }}</button> } @else { {{ row.entry.text }} }<span class="moved small muted number">{{ row.debit ? 'Debit ' + euros(row.debit) : 'Credit ' + euros(row.credit) }}</span></td>
                <td class="end number side">{{ row.debit ? euros(row.debit) : '' }}</td><td class="end number side">{{ row.credit ? euros(row.credit) : '' }}</td><td class="end number">{{ euros(row.balance) }}</td></tr>
            }
            @if (before()) { <tr class="muted"><td class="number">{{ day(from()!) }}</td><td class="what">What there was</td><td class="side"></td><td class="side"></td><td class="end number">{{ euros(before()) }}</td></tr> }
          </tbody>
        </table>
      } @else { <ox-empty-state icon="pi pi-book" title="Nothing on this account" text="Nothing was booked on it in these months." /> }
    </section>
  `,
  styles: [LOOK, `
    :host { display: block; container-type: inline-size; }
    table { width: 100%; border-collapse: collapse; }
    th { color: var(--p-text-muted-color); font-size: 0.8125rem; font-weight: 500; text-align: start; }
    th.end { text-align: end; }
    :is(th, td) { padding: 0.5rem 0.75rem; vertical-align: baseline; }
    :is(th, td):first-child { padding-inline-start: 1rem; }
    :is(th, td):last-child { padding-inline-end: 1rem; }
    :is(th, td):not(.what) { width: 1%; white-space: nowrap; }
    td { border-top: 1px solid var(--p-content-border-color); }
    .moved { display: none; }
    @container (max-width: 34rem) { .side { display: none; } .moved { display: block; } }
  `],
})
export class AccountCard {
  private readonly desk = inject(Desk);
  private readonly books = inject(Books);
  readonly account = input.required<string>();
  readonly from = input.required<string | null>();
  readonly to = input.required<string>();
  protected readonly euros = money;
  protected readonly day = shortDay;
  protected readonly name = computed(() => accountName(this.account()));
  /** Income and costs begin every period with nothing. */
  protected readonly before = computed(() => {
    if (!this.from() || ['income', 'cost'].includes(accountOf(this.account()).kind)) return 0;
    return this.books.journal().filter(({ date }) => date < this.from()!).flatMap(({ legs }) => legs).filter(({ account }) => account === this.account()).reduce((all, leg) => all + this.sign(leg.debit - leg.credit), 0);
  });
  /** Newest first, each with the balance after it. */
  protected readonly rows = computed(() => {
    let balance = this.before();
    return this.books.journal().filter(({ date }) => (!this.from() || date >= this.from()!) && date <= this.to()).reverse()
      .flatMap((entry) => entry.legs.filter(({ account }) => account === this.account()).map(({ debit, credit }, at) => ({ key: `${entry.id}-${at}`, entry, debit, credit })))
      .map((row) => ({ ...row, balance: (balance += this.sign(row.debit - row.credit)) }))
      .reverse();
  });
  protected readonly now = computed(() => this.rows()[0]?.balance ?? this.before());

  private sign(cents: number): number {
    return isLeft(this.account()) ? cents : -cents;
  }
  protected open({ from }: Entry): void {
    this.desk.show(from!.page, from!.id);
  }
}
