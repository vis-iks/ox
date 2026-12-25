import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { TableModule } from '@openng/optimus-ui/table';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxKpi, type OxKpiDelta } from 'optimus-ext/kpi';
import { Books, type Standing } from './books';
import { Desk, SHOWN, type Shown } from './desk';
import { LOOK } from './look';
import { StatusTag } from './status-tag';
import { count, daysBetween, dueWord, longDay, money, moneyRound, monthOf, quarterBefore, quarterOf, shortDay, sum, today } from './words';

/** Every invoice, with what is still to come in. */
@Component({
  selector: 'ox-ledger-invoices',
  imports: [FormsModule, IconField, InputIcon, InputText, OxEmptyState, OxKpi, SelectButton, StatusTag, TableModule],
  template: `
    <div class="figures">
      <ox-kpi label="Still to come in" [value]="round(open())" [note]="countOf(openOnes().length)" />
      <ox-kpi label="Late" [value]="round(late())" [note]="lateOnes().length ? longest() + ' at most' : 'Everybody is on time'" />
      <ox-kpi label="Sold this quarter" [value]="round(sold())" [delta]="delta()" comparison="vs last quarter" [trend]="months()" [trendFormatter]="euro" />
      <ox-kpi label="Paid after" [value]="'' + pace()" unit="days" note="on average" [trend]="paces()" [trendFormatter]="days" />
    </div>
    <div class="line wrap">
      <p-selectbutton size="small" ariaLabel="Which invoices" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="$any(ways())" [ngModel]="desk.shown()" (ngModelChange)="desk.shown.set($event)" />
      <p-iconfield class="find"><p-inputicon class="pi pi-search" /><input pInputText pSize="small" fluid type="search" data-find aria-label="Search the invoices" placeholder="Number, customer or subject" [ngModel]="desk.query()" (ngModelChange)="desk.query.set($event)" /></p-iconfield>
    </div>
    @if (rows().length) {
      <p-table class="box" size="small" dataKey="id" [value]="$any(rows())" [rowTrackBy]="byId">
        <ng-template #header>
          <tr>
            <th pSortableColumn="number" class="nr">Number <p-sortIcon field="number" /></th><th pSortableColumn="name" class="first">Customer <p-sortIcon field="name" /></th><th pSortableColumn="date" class="wide">Date <p-sortIcon field="date" /></th>
            <th pSortableColumn="due" class="wide">To be paid <p-sortIcon field="due" /></th><th class="state">Status</th><th pSortableColumn="total" class="right">Amount <p-sortIcon field="total" /></th>
          </tr>
        </ng-template>
        <ng-template #body let-row>
          @let own = row.own;
          <tr class="row">
            <td class="number nr"><button type="button" class="link open" [attr.aria-label]="'Open ' + (own.invoice.number ?? 'the draft') + (row.name ? ' for ' + row.name : '')" (click)="desk.show('invoices', row.id)">{{ own.invoice.number ?? 'Draft' }}</button></td>
            <td class="first"><span class="cut block strong">{{ row.name || 'No customer yet' }}</span><span class="cut block small muted"><span class="phone">{{ own.invoice.number ?? 'Draft' }}, </span>{{ own.invoice.about || 'No subject yet' }}</span></td>
            <td class="wide number muted">{{ short(own.invoice.date) }}</td>
            <td class="wide number" [class.bad]="own.status === 'late'" [title]="own.open > 0 ? long(own.due) : ''">{{ own.open > 0 ? dueWord(own.due) : '' }}</td>
            <td class="state"><ox-ledger-status [status]="own.status" /></td>
            <td class="right number">{{ euros(row.total) }}@if (own.status === 'partly' || (own.status === 'late' && own.paid)) { <span class="block small muted">{{ euros(own.open) }} open</span> }<span class="phone tag"><ox-ledger-status [status]="own.status" /></span></td>
          </tr>
        </ng-template>
      </p-table>
    } @else if (desk.query() || desk.shown() !== 'all') {
      <ox-empty-state icon="pi pi-file" title="Nothing here" text="No invoice fits what you asked for." actionLabel="Show everything" (onAction)="desk.shown.set('all'); desk.query.set('')" />
    } @else { <ox-empty-state icon="pi pi-file" title="No invoices yet" text="Your first one takes a minute." actionLabel="New invoice" (onAction)="books.add()" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; }
    .figures { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    p-selectbutton { min-width: 0; overflow-x: auto; scrollbar-width: none; }
    .find { flex: 1 1 14rem; max-width: 22rem; margin-inline-start: auto; }
    .block { display: block; }
    th { white-space: nowrap; }
    .first { width: 100%; max-width: 0; }
    .right { text-align: end; }
    .phone { display: none; }
    tr.row { position: relative; }
    tr.row:hover > td { background: var(--p-content-hover-background); }
    /* The whole row opens the invoice. */
    .open::after { content: ''; position: absolute; inset: 0; }
    .open:hover { color: inherit; text-decoration: none; }
    .open:focus-visible { outline: 0 none; }
    .open:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    @container (max-width: 60rem) { .figures { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @container (max-width: 44rem) { .wide { display: none; } .find { max-width: none; } }
    @container (max-width: 32rem) {
      p-selectbutton { --p-togglebutton-sm-padding: 0.25rem 0; }
      .find { flex-basis: 100%; }
      .state { display: none; }
      /* Out of sight, and still the button that the whole row is. */
      tr > .nr.nr { width: 0; max-width: 0; padding-inline: 0; overflow: hidden; color: transparent; font-size: 0; }
      th.nr > * { display: none; }
      .phone { display: inline; }
      .phone.tag { display: block; margin-top: 0.25rem; }
    }
  `],
})
export class InvoicesPage {
  protected readonly desk = inject(Desk);
  protected readonly books = inject(Books);
  protected readonly euros = money;
  protected readonly round = moneyRound;
  protected readonly euro = (value: number): string => moneyRound(value);
  protected readonly short = shortDay;
  protected readonly long = longDay;
  protected readonly dueWord = dueWord;
  protected readonly byId = (_: number, row: { readonly id: string }): string => row.id;
  protected readonly countOf = (many: number): string => count(many, 'invoice');

  protected readonly openOnes = computed(() => this.books.standings().filter(({ open }) => open > 0));
  protected readonly lateOnes = computed(() => this.openOnes().filter(({ status }) => status === 'late'));
  protected readonly open = computed(() => sum(this.openOnes().map((own) => own.open)));
  protected readonly late = computed(() => sum(this.lateOnes().map((own) => own.open)));
  protected readonly longest = computed(() => count(Math.max(...this.lateOnes().map(({ due }) => daysBetween(due, today()))), 'day'));
  private readonly quarter = quarterOf(today());
  protected readonly sold = computed(() => this.books.sold(this.quarter));
  protected readonly delta = computed<OxKpiDelta | null>(() => {
    const before = this.books.sold(quarterBefore(this.quarter));
    if (!before) return null;
    const share = Math.round((this.sold() / before - 1) * 100);
    return { text: `${share > 0 ? '+' : ''}${share}%`, direction: share > 0 ? 'up' : share < 0 ? 'down' : 'flat', tone: share > 0 ? 'good' : share < 0 ? 'bad' : 'neutral' };
  });
  protected readonly months = computed(() => [7, 6, 5, 4, 3, 2, 1, 0].map((back) => this.books.sold(monthOf(today(), -back))));
  /** From the day of each invoice until the last of it was in, oldest first. */
  protected readonly paces = computed(() => this.books.standings().filter(({ status }) => status === 'paid').flatMap(({ invoice }) => {
    const last = this.books.bank().find(({ match }) => match?.id === invoice.id);
    return last ? [daysBetween(invoice.date, last.date)] : [];
  }).reverse());
  protected readonly pace = computed(() => Math.round(sum(this.paces()) / Math.max(1, this.paces().length)));
  protected readonly days = (many: number): string => count(many, 'day');

  protected readonly ways = computed(() => (Object.keys(SHOWN) as Shown[]).map((value) => ({ value, label: `${{ all: 'All', draft: 'Drafts', open: 'Open', late: 'Late', paid: 'Done' }[value]} ${this.fits(value).length}` })));
  /** The rows of the list, with what the table sorts by. */
  protected readonly rows = computed(() => {
    const query = this.desk.query().trim().toLowerCase();
    return this.fits(this.desk.shown()).filter(({ invoice, customer }) => !query || `${invoice.number ?? 'draft'} ${customer?.name ?? ''} ${invoice.about}`.toLowerCase().includes(query))
      .map((own) => ({ own, id: own.invoice.id, number: own.invoice.number ?? '9999', name: own.customer?.name ?? '', date: own.invoice.date, due: own.open > 0 ? own.due : '9999', total: own.totals.total }));
  });

  private fits(shown: Shown): readonly Standing[] {
    return this.books.standings().filter(({ status }) => shown === 'all' || SHOWN[shown].includes(status));
  }
}
