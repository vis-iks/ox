import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { type PivotResult, heatRatio } from './pivot-model';
import { PivotStyle } from './pivot-style';

export interface PivotCell {
  readonly row: string;
  readonly column: string;
  readonly value: number | null;
  readonly count: number;
}

/** Attributes for each element, through `pt` (`{ cell: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface PivotPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  wrap?: Record<string, unknown>;
  table?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  columnHeader?: Record<string, unknown>;
  row?: Record<string, unknown>;
  rowHeader?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  button?: Record<string, unknown>;
  value?: Record<string, unknown>;
  summary?: Record<string, unknown>;
}

/**
 * The texts it shows or speaks. The spoken one is a key of Optimus's `translation.aria`
 * (`cellLabel`: `{row}`, `{column}`, `{value}`); the visible ones are top-level keys of the
 * translation (`total`; `summary` with `{rows}`, `{columns}`, `{row}`, `{column}`, `{value}`; `empty`).
 * Set them with `Optimus.setTranslation`.
 */
export const PIVOT_TRANSLATION_KEYS = {
  cellLabel: 'oxPivotCellLabel',
  total: 'oxPivotTotal',
  summary: 'oxPivotSummary',
  empty: 'oxPivotEmpty',
} as const;

const DEFAULT_TEXTS = {
  cellLabel: '{row}, {column}: {value}. Show the records',
  total: 'Total',
  summary: '{rows} × {columns} table; highest: {row} / {column} at {value}.',
  empty: 'No records to summarise.',
};

type PivotTexts = typeof DEFAULT_TEXTS;

const PIVOT_INSTANCE = new InjectionToken<OxPivot>('PIVOT_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A pivot / crosstab: a `PivotResult` as a table, row keys down, column keys across, the aggregate
 * in each cell with row, column and grand totals. `heat` shades cells by value with the primary
 * colour; the number is always printed, so the shade is never the only signal. A cell is a button
 * when `drillable`: it emits `cellSelected` for the page to show the records behind it. A sentence
 * for screen readers names the highest cell; `showSummary` shows it under the table. Numbers read with `Intl` in `locale`, or `formatter`.
 *
 * ```html
 * <ox-pivot [result]="result" rowHeader="Region" ariaLabel="Sales by region and quarter" (cellSelected)="open($event)" />
 * ```
 */
@Component({
  selector: 'ox-pivot',
  imports: [Bind],
  template: `
    @let data = result();
    @let texts = texts$();
    <div [class]="cx('wrap')" [pBind]="ptm('wrap')" role="region" tabindex="0" [attr.aria-label]="ariaLabel()">
      <table [class]="cx('table')" [pBind]="ptm('table')">
        <thead>
          <tr>
            <th scope="col" [class]="cx('corner')" [pBind]="ptm('corner')">{{ rowHeader() }}</th>
            @for (column of data.columnKeys; track column) {
              <th scope="col" [class]="cx('columnHeader')" [pBind]="ptm('columnHeader')">{{ columnLabel()(column) }}</th>
            }
            @if (totals()) {
              <th scope="col" [class]="cx('columnHeader', { total: true })" [pBind]="ptm('columnHeader')">{{ texts.total }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of data.rowKeys; track row; let r = $index) {
            <tr [class]="cx('row', { selected: selected()?.row === row })" [pBind]="ptm('row')">
              <th scope="row" [class]="cx('rowHeader')" [pBind]="ptm('rowHeader')">{{ rowLabel()(row) }}</th>
              @for (column of data.columnKeys; track column; let c = $index) {
                @let value = data.cells[r][c];
                @let isSelected = selected()?.row === row && selected()?.column === column;
                <td [class]="cx('cell', { selected: isSelected })" [pBind]="ptm('cell')" [style.--ox-pivot-heat]="heat() ? shade(value) : null">
                  @if (drillable() && value !== null) {
                    <button
                      type="button"
                      [class]="cx('button')"
                      [pBind]="ptm('button')"
                      [attr.aria-pressed]="isSelected"
                      [attr.aria-label]="cellLabel(texts, row, column, value)"
                      (click)="cellSelected.emit({ row, column, value, count: data.counts[r][c] })"
                    >
                      {{ format()(value) }}
                    </button>
                  } @else {
                    <span [class]="cx('value')" [pBind]="ptm('value')">{{ value === null ? '·' : format()(value) }}</span>
                  }
                </td>
              }
              @if (totals()) {
                <td [class]="cx('cell', { total: true })" [pBind]="ptm('cell')">{{ show(data.rowTotals[r]) }}</td>
              }
            </tr>
          }
        </tbody>
        @if (totals()) {
          <tfoot>
            <tr>
              <th scope="row" [class]="cx('rowHeader', { total: true })" [pBind]="ptm('rowHeader')">{{ texts.total }}</th>
              @for (value of data.columnTotals; track $index) {
                <td [class]="cx('cell', { total: true })" [pBind]="ptm('cell')">{{ show(value) }}</td>
              }
              <td [class]="cx('cell', { total: true, grand: true })" [pBind]="ptm('cell')">{{ show(data.grandTotal) }}</td>
            </tr>
          </tfoot>
        }
      </table>
    </div>
    <p [class]="cx('summary', { spoken: !showSummary() && data.rowKeys.length > 0 })" [pBind]="ptm('summary')">{{ summary() }}</p>
  `,
  providers: [PivotStyle, { provide: PIVOT_INSTANCE, useExisting: OxPivot }, { provide: PARENT_INSTANCE, useExisting: OxPivot }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxPivot extends BaseComponent<PivotPassThrough> {
  componentName = 'OxPivot';
  $pcOxPivot: OxPivot | undefined = inject(PIVOT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PivotStyle);

  /** The crosstab to show: what `pivot()` returns for your records. */
  readonly result = input.required<PivotResult>();
  /** The name of the row dimension, in the top-left corner. */
  readonly rowHeader = input('');
  /** What the table is: the accessible name of the scrollable region. */
  readonly ariaLabel = input.required<string>();
  /** Shade cells by value with the primary colour. */
  readonly heat = input(true, { transform: booleanAttribute });
  /** Row, column and grand totals. */
  readonly totals = input(true, { transform: booleanAttribute });
  /** Cells are buttons that emit `cellSelected`. */
  readonly drillable = input(true, { transform: booleanAttribute });
  /** Shows the sentence that names the highest cell under the table; without it only a screen reader reads it. No records is always said. */
  readonly showSummary = input(false, { transform: booleanAttribute });
  /** Smaller cells for a wide matrix. */
  readonly dense = input(false, { transform: booleanAttribute });
  /** The cell shown as selected (the one whose records are open); the table does not set it, so keep it from `cellSelected`. */
  readonly selected = input<{ readonly row: string; readonly column: string } | null>(null);
  /** How a number reads; by default `Intl.NumberFormat` in `locale`. */
  readonly formatter = input<((value: number) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** Turns a row key into the text of its row header (a name for an id); the key itself by default. */
  readonly rowLabel = input<(key: string) => string>((key) => key);
  /** Turns a column key into the text of its column header (a name for an id); the key itself by default. */
  readonly columnLabel = input<(key: string) => string>((key) => key);
  /** A cell was pressed (with `drillable`): its row and column keys, value and record count, for showing the records behind it. */
  readonly cellSelected = output<PivotCell>();

  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), {
    initialValue: this.readTexts(),
  });

  protected readonly format = computed(() => {
    const custom = this.formatter();
    if (custom) return custom;
    const number = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 1 });
    return (value: number) => number.format(value);
  });

  protected readonly summary = computed(() => {
    const result = this.result();
    const texts = this.texts$();
    let best: { r: number; c: number; value: number } | null = null;
    result.cells.forEach((row, r) =>
      row.forEach((value, c) => {
        if (value !== null && (best === null || value > best.value)) best = { r, c, value };
      }),
    );
    if (best === null) return texts.empty;
    const top: { r: number; c: number; value: number } = best;
    return fill(texts.summary, {
      rows: result.rowKeys.length,
      columns: result.columnKeys.length,
      row: this.rowLabel()(result.rowKeys[top.r]),
      column: this.columnLabel()(result.columnKeys[top.c]),
      value: this.format()(top.value),
    });
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected shade(value: number | null): string {
    const { min, max } = this.result();
    return `${Math.round(heatRatio(value, min, max) * 40)}%`;
  }

  protected show(value: number | null): string {
    return value === null ? '' : this.format()(value);
  }

  protected cellLabel(texts: PivotTexts, row: string, column: string, value: number): string {
    return fill(texts.cellLabel, { row: this.rowLabel()(row), column: this.columnLabel()(column), value: this.format()(value) });
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): PivotTexts {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const top = (key: string): string | undefined => (typeof translation[key] === 'string' ? (translation[key] as string) : undefined);
    return {
      cellLabel: aria[PIVOT_TRANSLATION_KEYS.cellLabel] ?? DEFAULT_TEXTS.cellLabel,
      total: top(PIVOT_TRANSLATION_KEYS.total) ?? DEFAULT_TEXTS.total,
      summary: top(PIVOT_TRANSLATION_KEYS.summary) ?? DEFAULT_TEXTS.summary,
      empty: top(PIVOT_TRANSLATION_KEYS.empty) ?? DEFAULT_TEXTS.empty,
    };
  }
}
