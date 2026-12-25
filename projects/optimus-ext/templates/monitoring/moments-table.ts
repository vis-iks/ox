import { Component, computed, input } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { LOOK } from './look';
import type { Answer, Options, Reduce } from './model';
import { momentsTable } from './table-data';
import { format, reduced } from './units';
import { moment } from './words';

const FOOT: readonly { readonly id: Reduce; readonly name: string }[] = [{ id: 'min', name: 'Min' }, { id: 'mean', name: 'Mean' }, { id: 'max', name: 'Max' }];

/** The numbers behind a chart: a row for each moment, newest first, a column for each line. */
@Component({
  selector: 'ox-monitoring-moments',
  imports: [TableModule],
  template: `
    <p-table size="small" [value]="$any(rows())" [scrollable]="true" [scrollHeight]="height()" [tableStyle]="{ minWidth: 9 + heads().length * 7 + 'rem' }">
      <ng-template pTemplate="header"><tr><th scope="col" pFrozenColumn>Time</th>@for (head of heads(); track $index) { <th scope="col" class="end">{{ head }}</th> }</tr></ng-template>
      <ng-template pTemplate="body" let-row><tr><td pFrozenColumn class="number">{{ row.time }}</td>@for (value of row.values; track $index) { <td class="end number">{{ value }}</td> }</tr></ng-template>
      <ng-template pTemplate="footer">@for (own of foot(); track own.name) { <tr><td pFrozenColumn>{{ own.name }}</td>@for (value of own.values; track $index) { <td class="end number">{{ value }}</td> }</tr> }</ng-template>
      <ng-template pTemplate="emptymessage"><tr><td>No numbers in this time</td></tr></ng-template>
    </p-table>
  `,
  styles: [LOOK, `:host { display: block; min-height: 0; } td, th { white-space: nowrap; }`],
})
export class MomentsTable {
  readonly answer = input.required<Answer>();
  readonly options = input.required<Pick<Options, 'unit' | 'decimals'>>();
  readonly zone = input.required<string>();
  /** How high it gets before it scrolls; `flex` fills what is there. */
  readonly height = input('min(26rem, 60vh)');
  private readonly table = computed(() => momentsTable(this.answer()));
  protected readonly heads = computed(() => this.table().heads);
  protected readonly rows = computed(() => this.table().rows.map(({ at, values }) => ({ time: moment(at, this.zone()), values: values.map((value) => this.text(value)) })).reverse());
  protected readonly foot = computed(() => (this.answer().series.length ? FOOT.map(({ id, name }) => ({ name, values: this.answer().series.map((own) => this.text(reduced(own, id))) })) : []));

  private text(value: number | null): string {
    return format(value, this.options().unit, this.options().decimals);
  }
}
