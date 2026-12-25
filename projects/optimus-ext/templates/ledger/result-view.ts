import { Component, computed, inject, input } from '@angular/core';
import { ACCOUNTS, accountOf } from './accounts';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';
import type { AccountKind } from './model';
import { money, sum } from './words';

interface Row {
  readonly id: string;
  readonly name: string;
  readonly cents: number;
  /** Of the largest one, in percent. */
  readonly share: number;
}

/** What came in and went out in some months, and what you have and owe at the end of them. */
@Component({
  selector: 'ox-ledger-result',
  template: `
    <section class="box" aria-labelledby="ledger-profit">
      <header><h3 id="ledger-profit" class="grow">Profit and loss</h3></header>
      <div class="three">
        <p><span class="block small muted">Income</span><span class="big number">{{ euros(total(income())) }}</span></p>
        <p><span class="block small muted">Costs</span><span class="big number">{{ euros(total(costs())) }}</span></p>
        <p><span class="block small muted">{{ profit() < 0 ? 'Loss' : 'Profit' }}</span><span class="big number" [class.bad]="profit() < 0">{{ euros(profit()) }}</span></p>
      </div>
      <div class="two">
        @for (side of [{ name: 'Income', rows: income(), kind: 'income' }, { name: 'Costs', rows: costs(), kind: 'cost' }]; track side.kind) {
          <div>
            <h4 class="small muted">{{ side.name }}</h4>
            <ul>@for (row of side.rows; track row.id) { <li><button type="button" class="link bar" (click)="desk.show('books', row.id)"><span class="cut">{{ row.name }}</span><span class="number">{{ euros(row.cents) }}</span><span class="track" aria-hidden="true"><span [class]="side.kind" [style.width.%]="row.share"></span></span></button></li> } @empty { <li class="muted small">Nothing in these months</li> }</ul>
          </div>
        }
      </div>
    </section>
    <section class="box" aria-labelledby="ledger-balance">
      <header><h3 id="ledger-balance" class="grow">What you have and owe</h3></header>
      <div class="two">
        @for (side of sheet(); track side.name) {
          <table>
            <caption class="small muted">{{ side.name }}</caption>
            <tbody>@for (row of side.rows; track row.id) { <tr><td>@if (row.id) { <button type="button" class="link" (click)="desk.show('books', row.id)">{{ row.name }}</button> } @else { {{ row.name }} }</td><td class="end number">{{ euros(row.cents) }}</td></tr> }</tbody>
            <tfoot><tr><td>Total</td><td class="end number">{{ euros(total(side.rows)) }}</td></tr></tfoot>
          </table>
        }
      </div>
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; container-type: inline-size; }
    .block { display: block; }
    .big { font-size: 1.375rem; font-weight: 600; line-height: 1.4; }
    .three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; padding: 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1.5rem 2.5rem; padding: 1rem; }
    h4 { margin: 0 0 0.5rem; font-weight: 500; }
    .bar { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.25rem 1rem; width: 100%; padding: 0.375rem 0; }
    .track { grid-column: 1 / -1; height: 0.375rem; border-radius: var(--p-content-border-radius); background: var(--p-content-border-color); overflow: hidden; }
    .track > span { display: block; height: 100%; border-radius: inherit; background: var(--p-primary-color); }
    .track > .cost { background: var(--p-text-muted-color); }
    table { width: 100%; border-collapse: collapse; }
    caption { padding-bottom: 0.25rem; font-weight: 500; text-align: start; }
    td { padding: 0.4375rem 0; border-top: 1px solid var(--p-content-border-color); }
    tfoot td { font-weight: 600; }
    @container (max-width: 40rem) { .two { grid-template-columns: minmax(0, 1fr); } .big { font-size: 1.125rem; } }
  `],
})
export class ResultView {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  readonly from = input.required<string | null>();
  readonly to = input.required<string>();
  protected readonly euros = money;
  protected readonly total = (rows: readonly Row[]): number => sum(rows.map(({ cents }) => cents));
  private readonly within = computed(() => this.books.balances(this.from(), this.to()));
  private readonly until = computed(() => this.books.balances(null, this.to()));
  protected readonly income = computed(() => this.rows('income', this.within(), -1).sort((a, b) => b.cents - a.cents));
  protected readonly costs = computed(() => this.rows('cost', this.within(), 1).sort((a, b) => b.cents - a.cents));
  protected readonly profit = computed(() => this.total(this.income()) - this.total(this.costs()));
  /** The two sides are always the same: all that you have is somebody's, or yours. */
  protected readonly sheet = computed(() => {
    const until = this.until();
    const made = -sum([...until].filter(([id]) => ['income', 'cost'].includes(accountOf(id).kind)).map(([, cents]) => cents));
    return [
      { name: 'You have', rows: this.rows('have', until, 1) },
      { name: 'Where it comes from', rows: [...this.rows('owe', until, -1), ...this.rows('own', until, -1), { id: '', name: 'Profit until then', cents: made, share: 0 }] },
    ];
  });

  private rows(kind: AccountKind, balances: ReadonlyMap<string, number>, sign: 1 | -1): Row[] {
    const all = ACCOUNTS.filter((own) => own.kind === kind).map(({ id, name }) => ({ id, name, cents: (balances.get(id) ?? 0) * sign })).filter(({ cents }) => cents);
    const most = Math.max(1, ...all.map(({ cents }) => cents));
    return all.map((own) => ({ ...own, share: Math.max(0, (own.cents / most) * 100) }));
  }
}
