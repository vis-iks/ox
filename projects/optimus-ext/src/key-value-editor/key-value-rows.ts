/** One row of a key–value table: a header, a query parameter, a variable, a form field. */
export interface KeyValueRow {
  readonly key: string;
  readonly value: string;
  readonly enabled: boolean;
  /** Masked on screen. */
  readonly secret?: boolean;
  readonly description?: string;
}

/** A row list with one row changed. */
export function patchRow(rows: readonly KeyValueRow[], index: number, change: Partial<KeyValueRow>): KeyValueRow[] {
  return rows.map((row, at) => (at === index ? { ...row, ...change } : row));
}
