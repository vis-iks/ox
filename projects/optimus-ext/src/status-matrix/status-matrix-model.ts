/** How a status reads: its colour and glyph (never colour alone). The names are Optimus's severities. */
export type StatusSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

/** A row or a column of the matrix; labels are already in the reader's language. */
export interface StatusMatrixAxis {
  readonly id: string;
  readonly label: string;
  /** A second, muted line (a team, a version, a time). */
  readonly hint?: string;
}

/** One cell: a status (a `StatusMatrixLegend` id) with an optional short value and longer detail. */
export interface StatusMatrixCell {
  readonly status: string;
  /** The value drawn in the cell (`99.9%`, `v2.4.1`). */
  readonly text?: string;
  /** The cell's tooltip and spoken description. */
  readonly detail?: string;
  /** Outlines the cell (drift from a baseline, a changed value). */
  readonly marked?: boolean;
}

/** One status the matrix may show; also the legend entry. */
export interface StatusMatrixLegend {
  readonly id: string;
  readonly label: string;
  readonly severity: StatusSeverity;
}

/** The cell that was activated. */
export interface StatusMatrixSelection {
  readonly rowId: string;
  readonly columnId: string;
}

/** The key of a cell in `OxStatusMatrix.cells` and in `selected`. */
export function statusCellKey(rowId: string, columnId: string): string {
  return `${rowId}\u0000${columnId}`;
}

/** A position in the grid, by index. */
export interface MatrixPosition {
  readonly row: number;
  readonly column: number;
}

/**
 * Where an arrow, Home or End key moves from `at` in a grid of `rows` x `columns`, or `null` for a
 * key that does not move. Home and End go along the row; with `ctrl` to the corners.
 */
export function moveCell(at: MatrixPosition, key: string, rows: number, columns: number, ctrl = false): MatrixPosition | null {
  const lastRow = rows - 1;
  const lastColumn = columns - 1;
  switch (key) {
    case 'ArrowRight':
      return { row: at.row, column: Math.min(lastColumn, at.column + 1) };
    case 'ArrowLeft':
      return { row: at.row, column: Math.max(0, at.column - 1) };
    case 'ArrowDown':
      return { row: Math.min(lastRow, at.row + 1), column: at.column };
    case 'ArrowUp':
      return { row: Math.max(0, at.row - 1), column: at.column };
    case 'Home':
      return { row: ctrl ? 0 : at.row, column: 0 };
    case 'End':
      return { row: ctrl ? lastRow : at.row, column: lastColumn };
    default:
      return null;
  }
}

/** The glyph (an icon class) of each severity, so a status is never colour alone. */
export const STATUS_ICONS: Readonly<Record<StatusSeverity, string>> = {
  success: 'pi pi-check-circle',
  info: 'pi pi-info-circle',
  warn: 'pi pi-exclamation-triangle',
  danger: 'pi pi-times-circle',
  secondary: 'pi pi-minus',
};
