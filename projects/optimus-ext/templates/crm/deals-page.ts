import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Book } from './book';
import { BulkBar } from './bulk-bar';
import { DealBoard } from './deal-board';
import { DealForecast } from './deal-forecast';
import { Desk } from './desk';
import { FilterBar } from './filter-bar';
import { Filters, NOBODY } from './filters';
import { LOOK } from './look';
import { RecordsTable } from './records-table';
import { count, money, sum } from './words';

/** The deals in three ways: per stage, per month in which they are expected, and in a table. The search is the same in each. */
@Component({
  selector: 'ox-crm-deals',
  imports: [BulkBar, DealBoard, DealForecast, FilterBar, FormsModule, OxEmptyState, RecordsTable, SelectButton],
  template: `
    <header class="line wrap">
      <div class="grow">
        <h2 class="number">{{ euros(worth()) }}</h2>
        <p class="muted small number">{{ words(open().length, 'open deal') }}, about {{ euros(likely()) }} will be won</p>
      </div>
      <p-selectbutton size="small" ariaLabel="How to show the deals" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="views" [ngModel]="desk.dealView()" (ngModelChange)="desk.dealView.set($event)" />
    </header>
    @if (desk.dealView() === 'table') {
      <ox-crm-table kind="deal" [hint]="hint" [search]="filters.deals" />
      <ox-crm-bulk />
    } @else {
      <ox-crm-filter-bar [search]="filters.deals" [placeholder]="hint" />
      @if (!filters.deals.shown().length) { <ox-empty-state icon="pi pi-filter-slash" title="Nothing fits" text="Take something out of the search, or start again." actionLabel="Show everything" (onAction)="filters.deals.clear()" /> }
      @else if (desk.dealView() === 'board') { <ox-crm-board [deals]="filters.deals.shown()" /> }
      @else { <ox-crm-forecast [deals]="filters.deals.shown()" [owners]="owners()" /> }
    }
  `,
  styles: [LOOK, `:host { display: flex; flex-direction: column; gap: 1rem; height: 100%; min-height: 0; } header.line { gap: 0.75rem 1.25rem; } header > .grow { flex-basis: 14rem; }`],
})
export class DealsPage {
  protected readonly desk = inject(Desk);
  protected readonly filters = inject(Filters);
  private readonly book = inject(Book);
  protected readonly hint = 'Search, or stage: value: is:slow';
  protected readonly euros = money;
  protected readonly words = count;
  protected readonly views = [{ value: 'board', label: 'Board' }, { value: 'forecast', label: 'Forecast' }, { value: 'table', label: 'Table' }];
  protected readonly open = computed(() => this.filters.deals.shown().filter(({ stage }) => !this.desk.stage(stage).end));
  protected readonly worth = computed(() => sum(this.open().map(({ value }) => value)));
  protected readonly likely = computed(() => this.book.weighted(this.open()));
  protected readonly owners = computed(() => this.filters.deals.owners().filter((id) => id !== NOBODY));
}
