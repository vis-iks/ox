/** A column: someone or something that can hold a tick for each row. Labels are already in the reader's language. */
export interface CheckboxMatrixColumn {
  readonly id: string;
  readonly label: string;
  /** A second line under the label; the count of ticks when absent. */
  readonly hint?: string;
}

/** A row; rows with the same `group` sit under one heading. */
export interface CheckboxMatrixRow {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly group?: string;
}

/** One cell that changed: the box of `rowId` in `columnId` is now `checked`. */
export interface CheckboxMatrixChange {
  readonly rowId: string;
  readonly columnId: string;
  readonly checked: boolean;
}

/** Rows under one heading; `name` is `null` for rows without a group. */
export interface CheckboxMatrixGroup {
  readonly name: string | null;
  readonly rows: readonly CheckboxMatrixRow[];
}

/** The key of a ticked cell in `checked`, and of a locked cell in `locked`. */
export function checkboxMatrixKey(rowId: string, columnId: string): string {
  return `${rowId}\u0000${columnId}`;
}

/** The rows cut into groups, in the order each group first appears. */
export function groupRows(rows: readonly CheckboxMatrixRow[]): readonly CheckboxMatrixGroup[] {
  const groups = new Map<string | null, CheckboxMatrixRow[]>();
  for (const row of rows) {
    const key = row.group ?? null;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups].map(([name, members]) => ({ name, rows: members }));
}

/** How many of `rows` are ticked in each column, by column id. */
export function columnCounts(rows: readonly CheckboxMatrixRow[], columns: readonly CheckboxMatrixColumn[], checked: ReadonlySet<string>): ReadonlyMap<string, number> {
  return new Map(columns.map((column) => [column.id, rows.filter((row) => checked.has(checkboxMatrixKey(row.id, column.id))).length]));
}

/** Whether none, some or all of a group's rows are ticked in a column. */
export function groupState(group: CheckboxMatrixGroup, columnId: string, checked: ReadonlySet<string>): 'none' | 'some' | 'all' {
  const count = group.rows.filter((row) => checked.has(checkboxMatrixKey(row.id, columnId))).length;
  return count === 0 ? 'none' : count === group.rows.length ? 'all' : 'some';
}

/** The changes that tick (or untick) a whole group in a column; locked cells and cells already so are skipped. */
export function groupChanges(group: CheckboxMatrixGroup, columnId: string, wanted: boolean, checked: ReadonlySet<string>, locked: ReadonlyMap<string, string>): readonly CheckboxMatrixChange[] {
  return group.rows
    .filter((row) => checked.has(checkboxMatrixKey(row.id, columnId)) !== wanted && !locked.has(checkboxMatrixKey(row.id, columnId)))
    .map((row) => ({ rowId: row.id, columnId, checked: wanted }));
}
