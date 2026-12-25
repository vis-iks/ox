import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { ACCOUNTS, BANK, CUSTOMERS_OWE, SUPPLIERS, UNSORTED, accountName } from './accounts';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';
import type { BankLine, Match } from './model';
import { count, money, shortDay, today } from './words';

/** What went over the bank. Each line belongs to an invoice, a receipt or an account; most of them the page finds by itself. */
@Component({
  selector: 'ox-ledger-bank',
  imports: [Button, FormsModule, OxEmptyState, Select, Tag],
  template: `
    <div class="line wrap">
      <p><span class="block small muted">On the bank now</span><span class="big number">{{ euros(balance()) }}</span></p>
      @if (sure() > 1) { <p-button class="all" size="small" icon="pi pi-check" [label]="'Match the ' + sure() + ' that are sure'" (onClick)="books.matchSure()" /> }
    </div>
    <section class="box" aria-labelledby="ledger-open">
      <header><h3 id="ledger-open" class="grow">What is this for?</h3>@if (todo().length) { <span class="muted small">{{ countOf(todo().length) }}</span> }</header>
      <ul>
        @for (own of todo(); track own.line.id) {
          <li class="open">
            <div class="who"><span class="cut strong">{{ own.line.name }}</span><span class="cut small muted">{{ day(own.line.date) }}, {{ own.line.text }}</span></div>
            <span class="number strong sum" [class.in]="own.line.cents > 0">{{ signed(own.line.cents) }}</span>
            <div class="guess">
              @if (picking() === own.line.id || !own.guess) {
                <p-select size="small" fluid filter autofocusFilter filterBy="label" appendTo="body" [group]="true" optionLabel="label" optionValue="value" optionGroupLabel="label" optionGroupChildren="items" placeholder="Choose what it is for" [ariaLabel]="'What ' + own.line.name + ' is for'" [options]="$any(choices(own.line))" [ngModel]="null" (ngModelChange)="pick(own.line, $event)" />
                @if (own.guess) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Back to the suggestion" (onClick)="picking.set(null)" /> }
              } @else {
                <div class="who grow"><span class="cut">{{ own.guess.label }}</span><span class="small muted line">@if (!own.guess.sure) { <p-tag severity="warn" value="Have a look" /> }{{ own.guess.why }}</span></div>
                <span class="buttons"><p-button size="small" severity="secondary" [text]="true" label="Something else" (onClick)="picking.set(own.line.id)" />
                <p-button size="small" severity="secondary" [outlined]="true" label="Match" [ariaLabel]="'Match ' + own.line.name + ' with ' + own.guess.label" (onClick)="books.match(own.line.id, own.guess.match)" /></span>
              }
            </div>
          </li>
        } @empty { <li><ox-empty-state icon="pi pi-check-circle" title="All matched" text="Every line of the bank has its place in the books." /></li> }
      </ul>
    </section>
    <section class="box" aria-labelledby="ledger-matched">
      <header><h3 id="ledger-matched" class="grow">Matched</h3></header>
      <ul>
        @for (line of done().slice(0, most()); track line.id) {
          <li class="done">
            <div class="who"><span class="cut">{{ line.name }}</span><span class="cut small muted">{{ day(line.date) }}, {{ line.text }}</span></div>
            <button type="button" class="link cut small what" (click)="open(line.match!)">{{ books.matchName(line.match!) }}</button>
            <span class="number sum" [class.in]="line.cents > 0">{{ signed(line.cents) }}</span>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" title="This is not right" [ariaLabel]="'Take the match of ' + line.name + ' away'" (onClick)="books.match(line.id, null)" />
          </li>
        }
      </ul>
      @if (done().length > most()) { <p-button class="older" size="small" severity="secondary" [text]="true" label="Show older ones" (onClick)="most.set(most() + 25)" /> }
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; box-sizing: border-box; max-width: 64rem; margin-inline: auto; padding-bottom: 2rem; }
    .block { display: block; }
    .big { font-size: 1.5rem; font-weight: 600; line-height: 1.3; }
    .all { margin-inline-start: auto; }
    li { display: grid; align-items: center; gap: 0.5rem 1rem; padding: 0.75rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .open { grid-template-columns: minmax(0, 1fr) 7rem minmax(0, 1.5fr); }
    .done { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) 7rem auto; padding-block: 0.5rem; }
    .who { display: grid; min-width: 0; line-height: 1.4; }
    .what { justify-self: start; max-width: 100%; }
    .sum { text-align: end; }
    .in { color: light-dark(var(--p-green-600), var(--p-green-400)); }
    .guess { display: flex; align-items: center; gap: 0.25rem; min-width: 0; }
    .guess p-select { flex: 1; min-width: 0; }
    .older { display: block; padding: 0.375rem 0.5rem; border-top: 1px solid var(--p-content-border-color); }
    .buttons { display: flex; flex: none; gap: 0.25rem; }
    .who p-tag { white-space: nowrap; }
    @container (max-width: 46rem) {
      .open { grid-template-columns: minmax(0, 1fr) auto; }
      .guess { grid-column: 1 / -1; }
      .done { grid-template-columns: minmax(0, 1fr) auto auto; }
      .what { grid-column: 1 / 3; grid-row: 2; }
    }
    @container (max-width: 32rem) { .guess:has(.buttons) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; } .buttons { flex-direction: row-reverse; justify-content: flex-end; } }
  `],
})
export class BankPage {
  protected readonly books = inject(Books);
  private readonly desk = inject(Desk);
  protected readonly euros = money;
  protected readonly day = shortDay;
  protected readonly signed = (cents: number): string => (cents > 0 ? `+${money(cents)}` : money(cents));
  protected readonly countOf = (many: number): string => count(many, 'line');
  /** The line for which you choose something else than what was suggested. */
  protected readonly picking = signal<string | null>(null);
  protected readonly most = signal(12);
  protected readonly todo = computed(() => this.books.unmatched().map((line) => ({ line, guess: this.books.suggest(line) })));
  protected readonly sure = computed(() => this.todo().filter(({ guess }) => guess?.sure).length);
  protected readonly done = computed(() => this.books.bank().filter(({ match }) => match));
  protected readonly balance = computed(() => this.books.balances(null, today()).get(BANK) ?? 0);

  /** What a line can be for: what is still open, and every account you book on yourself. */
  protected choices(line: BankLine): readonly { readonly label: string; readonly items: readonly { readonly label: string; readonly value: Match }[] }[] {
    const papers = line.cents > 0
      ? { label: 'Open invoices', items: this.books.standings().filter(({ open }) => open > 0).map(({ invoice, customer, open }) => ({ label: `${invoice.number} ${customer!.name}, ${money(open)}`, value: { kind: 'invoice', id: invoice.id } as const })) }
      : { label: 'Receipts to pay', items: this.books.receipts().filter((own) => own.booked && this.books.unpaid(own) > 0).map((own) => ({ label: `${own.supplier}, ${money(this.books.unpaid(own))}`, value: { kind: 'receipt', id: own.id } as const })) };
    const accounts = ACCOUNTS.filter(({ id }) => ![BANK, CUSTOMERS_OWE, SUPPLIERS, UNSORTED].includes(id)).map(({ id }) => ({ label: accountName(id), value: { kind: 'account', id } as const }));
    return [papers, { label: 'Accounts', items: accounts }].filter(({ items }) => items.length);
  }
  protected pick(line: BankLine, match: Match | null): void {
    if (!match) return;
    this.picking.set(null);
    this.books.match(line.id, match);
  }
  protected open({ kind, id }: Match): void {
    this.desk.show(kind === 'invoice' ? 'invoices' : kind === 'receipt' ? 'receipts' : 'books', id);
  }
}
