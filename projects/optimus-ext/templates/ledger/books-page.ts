import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { ACCOUNTS, KINDS, isLeft } from './accounts';
import { AccountCard } from './account-card';
import { Books } from './books';
import { Desk } from './desk';
import { EntryView } from './entry-view';
import { LOOK } from './look';
import { ResultView } from './result-view';
import { daysOf, money, quarterBefore, quarterOf, today } from './words';

/** The books: how you are doing, every booking, and what is on each account. */
@Component({
  selector: 'ox-ledger-books',
  imports: [AccountCard, Button, EntryView, FormsModule, OX_PAGE_LAYOUT_IMPORTS, OX_ROW_LIST_IMPORTS, ResultView, Select],
  template: `
    @let open = desk.place().id ?? 'result';
    <ox-page-layout narrow="one" [view]="desk.place().id ? 'main' : 'side'" (viewChange)="$event === 'side' && desk.show('books')">
      <nav oxPageSide aria-label="Books">
        <ul oxRowList>
          <li><button type="button" oxRow dense icon="pi pi-chart-bar" name="How you are doing" [selected]="open === 'result'" (click)="desk.show('books', 'result')"></button></li>
          <li><button type="button" oxRow dense icon="pi pi-list" name="Every booking" [selected]="open === 'journal'" (click)="desk.show('books', 'journal')"></button></li>
        </ul>
        @for (group of groups(); track group.id) {
          <h3 class="small muted">{{ group.name }}</h3>
          <ul oxRowList>
            @for (own of group.items; track own.id) { <li><button type="button" oxRow dense [name]="own.name" [selected]="open === own.id" (click)="desk.show('books', own.id)"><span class="number">{{ euros(own.cents) }}</span></button></li> }
          </ul>
        }
      </nav>
      <section oxPageMain class="stack" aria-label="What is open">
        <div class="line wrap">
          <button type="button" oxPageBack aria-label="Back to the accounts"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
          <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" ariaLabel="Which months" [options]="$any(periods)" [ngModel]="period()" (ngModelChange)="period.set($event)" />
          <p-button class="new" size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Book something yourself" (onClick)="desk.booking.set(true)" />
        </div>
        @switch (open) {
          @case ('result') { <ox-ledger-result [from]="days()[0]" [to]="days()[1]" /> }
          @case ('journal') {
            <ul class="journal">@for (entry of entries().slice(0, most()); track entry.id) { <li class="box"><ox-ledger-entry [entry]="entry" /></li> } @empty { <li class="muted">Nothing was booked in these months.</li> }</ul>
            @if (entries().length > most()) { <p-button class="older" size="small" severity="secondary" [text]="true" label="Show older ones" (onClick)="most.set(most() + 20)" /> }
          }
          @default { <ox-ledger-account [account]="open" [from]="days()[0]" [to]="days()[1]" /> }
        }
      </section>
    </ox-page-layout>
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    nav > h3 { margin: 1.25rem 0.875rem 0.375rem; font-weight: 500; }
    .new { margin-inline-start: auto; }
    .journal { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(22rem, 100%), 1fr)); gap: 1rem; }
    .journal .box { padding: 0.875rem 1rem; }
    .older { justify-self: start; }
  `],
})
export class BooksPage {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly euros = money;
  protected readonly most = signal(20);
  protected readonly periods = [{ value: 'this', label: 'This quarter' }, { value: 'last', label: 'Last quarter' }, { value: 'year', label: 'This year' }, { value: 'all', label: 'From the start' }];
  protected readonly period = signal('year');
  /** The first day that counts, or `null` for the start, and the last. */
  protected readonly days = computed<readonly [string | null, string]>(() => {
    const now = quarterOf(today());
    switch (this.period()) {
      case 'this': return daysOf(now);
      case 'last': return daysOf(quarterBefore(now));
      case 'year': return [`${today().slice(0, 4)}-01-01`, today()];
      default: return [null, today()];
    }
  });
  protected readonly entries = computed(() => this.books.journal().filter(({ date }) => (!this.days()[0] || date >= this.days()[0]!) && date <= this.days()[1]));
  /** Income and costs count within the months, all else is what it is at the end of them. */
  protected readonly groups = computed(() => {
    const [from, to] = this.days();
    const [within, until] = [this.books.balances(from, to), this.books.balances(null, to)];
    return KINDS.map(({ id, name }) => ({ id, name, items: ACCOUNTS.filter(({ kind }) => kind === id).map((own) => ({ ...own, cents: ((id === 'income' || id === 'cost' ? within : until).get(own.id) ?? 0) * (isLeft(own.id) ? 1 : -1) })) }));
  });
}
