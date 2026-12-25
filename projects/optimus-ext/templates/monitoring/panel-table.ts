import { Component, computed, input, signal } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { OxSparkline } from 'optimus-ext/sparkline';
import { TONES } from './colours';
import { TONE_ICONS } from './drawn';
import type { Answer, Panel } from './model';
import { type Cell, type TableRow, tableOf } from './table-data';

/** One row for each line with its last value, to sort by any column. */
@Component({
  selector: 'ox-monitoring-table',
  imports: [OxSparkline, TableModule],
  template: `
    <p-table [value]="rows()" size="small" [scrollable]="true" scrollHeight="flex" [customSort]="false">
      <ng-template pTemplate="header">
        <tr>
          @for (own of data().columns; track own.id) {
            <th scope="col" [class.end]="own.kind === 'value'" [class.trend]="own.kind === 'trend'" [attr.aria-sort]="sorted().by === own.id ? (sorted().down ? 'descending' : 'ascending') : null">
              @if (own.kind === 'trend') { <span class="hidden">{{ own.name }}</span> } @else { <button type="button" (click)="sort(own.id, own.kind === 'value')">{{ own.name }}@if (sorted().by === own.id) { <i [class]="sorted().down ? 'pi pi-arrow-down' : 'pi pi-arrow-up'" aria-hidden="true"></i> }</button> }
            </th>
          }
        </tr>
      </ng-template>
      <ng-template pTemplate="body" let-row>
        <tr>
          @for (own of data().columns; track own.id) {
            @let cell = cellOf(row, own.id);
            <td [class.end]="own.kind === 'value'" [class.trend]="own.kind === 'trend'">
              @if (cell?.values; as values) { <ox-sparkline [values]="values" [label]="own.name" severity="secondary" /> }
              @else if (cell) { <span [style.color]="cell.tone === 'warn' || cell.tone === 'bad' ? tones[cell.tone] : null">@if (icons[cell.tone]; as icon) { <i [class]="icon" aria-hidden="true"></i> }{{ cell.text }}</span> }
            </td>
          }
        </tr>
      </ng-template>
      <ng-template pTemplate="emptymessage"><tr><td [attr.colspan]="data().columns.length || 1">No numbers in this time</td></tr></ng-template>
    </p-table>
  `,
  styles: `
    :host { container-type: inline-size; display: block; height: 100%; min-height: 0; margin: 0 -0.75rem -0.5rem; font-size: 0.875rem; }
    p-table { --p-datatable-body-cell-sm-padding: 0.25rem 0.75rem; --p-datatable-header-cell-sm-padding: 0.25rem 0.75rem; }
    .end { text-align: end; font-variant-numeric: tabular-nums; }
    th button { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
    th button:hover { color: var(--p-primary-color); }
    i { margin-inline: 0.25rem; font-size: 0.75rem; }
    td { white-space: nowrap; }
    .trend { width: 6rem; }
    @container (max-width: 25rem) { .trend { display: none; } }
    ox-sparkline { display: block; width: 100%; min-width: 4rem; height: 1.25rem; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
})
export class TablePanel {
  readonly panel = input.required<Panel>();
  readonly answer = input.required<Answer>();
  protected readonly tones = TONES;
  protected readonly icons = TONE_ICONS;
  protected readonly sorted = signal<{ readonly by: string; readonly down: boolean }>({ by: '', down: false });
  protected readonly data = computed(() => tableOf(this.answer(), this.panel()));
  protected readonly rows = computed(() => {
    const { by, down } = this.sorted();
    if (!by) return [...this.data().rows];
    return [...this.data().rows].sort((a, b) => {
      const [x, y] = [a[by]?.value ?? null, b[by]?.value ?? null];
      const way = typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y), 'en', { numeric: true }) : (x ?? -Infinity) - (y ?? -Infinity);
      return down ? -way : way;
    });
  });
  protected cellOf(row: TableRow, column: string): Cell | undefined {
    return row[column];
  }
  protected sort(by: string, numbers: boolean): void {
    this.sorted.update((own) => (own.by !== by ? { by, down: numbers } : own.down === numbers ? { by, down: !numbers } : { by: '', down: false }));
  }
}
