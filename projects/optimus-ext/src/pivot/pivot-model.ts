/**
 * Crosstab maths for `ox-pivot`: rows × columns × one aggregate (count, sum, average, min, max)
 * with row, column and grand totals computed from the raw values (an average of averages would
 * lie). Pure.
 */

export type PivotAggregate = 'count' | 'sum' | 'avg' | 'min' | 'max';
export const PIVOT_AGGREGATES: readonly PivotAggregate[] = ['count', 'sum', 'avg', 'min', 'max'];

export interface PivotSpec<T> {
  /** The row key of a record (`team`, `host`). */
  readonly row: (record: T) => string;
  /** The column key of a record (`status`, an hour). */
  readonly column: (record: T) => string;
  /** The measured number; not needed for `count`. A `null` is left out. */
  readonly value?: (record: T) => number | null;
  readonly aggregate: PivotAggregate;
  /** Column order; by default the keys sorted naturally. */
  readonly columnOrder?: readonly string[];
  readonly rowOrder?: readonly string[];
}

export interface PivotResult {
  readonly aggregate: PivotAggregate;
  readonly rowKeys: readonly string[];
  readonly columnKeys: readonly string[];
  /** `cells[r][c]`, `null` where no record fell. */
  readonly cells: readonly (readonly (number | null)[])[];
  /** How many records each cell holds, for drill-down hints. */
  readonly counts: readonly (readonly number[])[];
  readonly rowTotals: readonly (number | null)[];
  readonly columnTotals: readonly (number | null)[];
  readonly grandTotal: number | null;
  /** The smallest and largest cell, for shading. */
  readonly min: number | null;
  readonly max: number | null;
}

class Accumulator {
  count = 0;
  sum = 0;
  min = Number.POSITIVE_INFINITY;
  max = Number.NEGATIVE_INFINITY;

  add(value: number): void {
    this.count++;
    this.sum += value;
    if (value < this.min) this.min = value;
    if (value > this.max) this.max = value;
  }

  result(aggregate: PivotAggregate, records: number): number | null {
    if (aggregate === 'count') return records;
    if (this.count === 0) return null;
    switch (aggregate) {
      case 'sum':
        return this.sum;
      case 'avg':
        return this.sum / this.count;
      case 'min':
        return this.min;
      default:
        return this.max;
    }
  }
}

const natural = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

function ordered(keys: Iterable<string>, order: readonly string[] | undefined): string[] {
  const all = [...keys];
  if (!order) return all.sort(natural);
  const known = order.filter((key) => all.includes(key));
  return [...known, ...all.filter((key) => !order.includes(key)).sort(natural)];
}

/** Groups the records by `row` and `column` keys and aggregates `value` for each cell, each row, each column and the whole; a record without a value counts only for `count`. */
export function pivot<T>(records: readonly T[], spec: PivotSpec<T>): PivotResult {
  const cellAcc = new Map<string, Map<string, { acc: Accumulator; records: number }>>();
  const rowAcc = new Map<string, { acc: Accumulator; records: number }>();
  const colAcc = new Map<string, { acc: Accumulator; records: number }>();
  const total = { acc: new Accumulator(), records: 0 };
  const slot = <K>(map: Map<K, { acc: Accumulator; records: number }>, key: K) => {
    let entry = map.get(key);
    if (!entry) map.set(key, (entry = { acc: new Accumulator(), records: 0 }));
    return entry;
  };

  for (const record of records) {
    const r = spec.row(record);
    const c = spec.column(record);
    let row = cellAcc.get(r);
    if (!row) cellAcc.set(r, (row = new Map()));
    const value = spec.value ? spec.value(record) : null;
    for (const entry of [slot(row, c), slot(rowAcc, r), slot(colAcc, c), total]) {
      entry.records++;
      if (value !== null && Number.isFinite(value)) entry.acc.add(value);
    }
  }

  const rowKeys = ordered(cellAcc.keys(), spec.rowOrder);
  const columnKeys = ordered(colAcc.keys(), spec.columnOrder);
  let min: number | null = null;
  let max: number | null = null;
  const cells = rowKeys.map((r) =>
    columnKeys.map((c) => {
      const entry = cellAcc.get(r)?.get(c);
      const value = entry && entry.records > 0 ? entry.acc.result(spec.aggregate, entry.records) : null;
      if (value !== null) {
        min = min === null ? value : Math.min(min, value);
        max = max === null ? value : Math.max(max, value);
      }
      return value;
    }),
  );
  const counts = rowKeys.map((r) => columnKeys.map((c) => cellAcc.get(r)?.get(c)?.records ?? 0));
  const resultOf = (entry: { acc: Accumulator; records: number } | undefined): number | null =>
    entry && entry.records > 0 ? entry.acc.result(spec.aggregate, entry.records) : null;

  return {
    aggregate: spec.aggregate,
    rowKeys,
    columnKeys,
    cells,
    counts,
    rowTotals: rowKeys.map((r) => resultOf(rowAcc.get(r))),
    columnTotals: columnKeys.map((c) => resultOf(colAcc.get(c))),
    grandTotal: resultOf(total),
    min,
    max,
  };
}

/** Where `value` sits between `min` and `max`, 0–1; 0 when they are equal. */
export function heatRatio(value: number | null, min: number | null, max: number | null): number {
  if (value === null || min === null || max === null || max === min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}
