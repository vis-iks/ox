import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxKpi } from 'optimus-ext/kpi';
import { dateOf } from './history';
import { LOOK } from './look';
import { Playback } from './playback';
import { type Column, REPORTS, Report, type Row } from './report';

/** The report over the map: the figures, a bar for each day, and the table. A row opens the day in History. */
@Component({
  selector: 'ox-fleet-report',
  imports: [DatePipe, OxEmptyState, OxKpi, TableModule],
  template: `
    <header><h2>{{ title() }}</h2><span class="muted">{{ first() | date: 'EEEE d MMMM' }}@if (report.days().length > 1) { to {{ last() | date: 'EEEE d MMMM' }} }</span></header>
    <div class="figures">@for (own of report.figures(); track own.label) { <ox-kpi [label]="own.label" [value]="own.value" [note]="own.note ?? null" /> }</div>
    @if (report.days().length > 1) {
      <figure>
        <figcaption>{{ report.bars().label }}</figcaption>
        <ol>@for (own of bars(); track own.day) { <li><span class="value">{{ own.text }}</span><i [style.height.%]="own.part" aria-hidden="true"></i><span class="muted">{{ own.at | date: 'EEEEE' }}<span class="date"> {{ own.at | date: 'd' }}</span></span></li> }</ol>
      </figure>
    }
    @if (report.rows().length) {
      <p-table [value]="report.rows()" size="small" dataKey="id" [sortField]="report.kind() === 'summary' || report.kind() === 'fuel' ? 'km' : 'order'" [sortOrder]="-1" [paginator]="report.rows().length > 25" [rows]="25" [tableStyle]="{ 'min-width': '40rem' }">
        <ng-template #header><tr>@for (own of report.columns(); track own.field) { <th [pSortableColumn]="sorts(own)" [class.right]="own.number"><span class="head">{{ own.label }}<p-sortIcon [field]="sorts(own)" /></span></th> }</tr></ng-template>
        <ng-template #body let-row>
          <tr>@for (own of report.columns(); track own.field; let first = $first) { <td [class.right]="own.number">@if (first) {<button type="button" (click)="open(row)">{{ row[own.field] }}</button>} @else {{{ own.number ? own.number(row[own.field]) : row[own.field] }}}</td> }</tr>
        </ng-template>
      </p-table>
    } @else {
      <ox-empty-state icon="pi pi-table" title="Nothing in this period" text="Nobody was on the road. Pick more days or other vehicles." />
    }
  `,
  styles: [LOOK, `
    :host { position: absolute; inset: 0; z-index: 2; box-sizing: border-box; overflow: auto; gap: 1.25rem; padding: 1.25rem 1.5rem 2rem; background: var(--p-content-background); color: var(--p-text-color); }
    header { display: grid; gap: 0.125rem; }
    .figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr)); gap: 0.75rem; }
    figure { display: grid; gap: 0.5rem; margin: 0; }
    figcaption { font-weight: 600; }
    ol { display: flex; align-items: end; gap: 0.5rem; height: 9rem; }
    ol li { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: flex-end; gap: 0.25rem; min-width: 0; height: 100%; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
    ol i { flex: none; width: 100%; max-width: 3.5rem; border-radius: var(--p-border-radius-sm) var(--p-border-radius-sm) 0 0; background: var(--p-primary-color); }
    ol .muted { font-size: 0.75rem; white-space: nowrap; }
    .head { display: inline-flex; align-items: center; gap: 0.375rem; white-space: nowrap; }
    td { font-variant-numeric: tabular-nums; }
    .right { text-align: end; }
    td button { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 500; text-align: start; cursor: pointer; }
    td button:hover { color: var(--p-primary-color); text-decoration: underline; }
    td button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    @media (max-width: 47.99rem) {
      :host { padding: 1rem 1rem 6rem; }
      ol { gap: 0.25rem; }
      .date { display: none; }
    }
  `],
})
export class ReportView {
  protected readonly report = inject(Report);
  private readonly playback = inject(Playback);
  protected readonly title = computed(() => REPORTS.find((own) => own.value === this.report.kind())!.label);
  protected readonly first = computed(() => dateOf(this.report.days()[0]));
  protected readonly last = computed(() => dateOf(this.report.days().at(-1)!));
  protected readonly bars = computed(() => {
    const bars = this.report.bars().bars;
    const most = Math.max(1, ...bars.map((own) => own.value));
    // The rest of the height is for the words above and below a bar.
    return bars.map((own) => ({ ...own, at: dateOf(own.day), part: (own.value / most) * 70 }));
  });

  /** A date is ordered by the day, not by its name. */
  protected sorts(column: Column): string {
    return column.field === 'date' ? 'order' : column.field;
  }

  protected open(row: Row): void {
    this.playback.show(row.vehicleId, row.day, row.minute || undefined);
  }
}
