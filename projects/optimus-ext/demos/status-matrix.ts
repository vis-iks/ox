import { Component, signal } from '@angular/core';
import { OxStatusCell, OxStatusIcon, OxStatusMatrix, type StatusMatrixCell, type StatusMatrixLegend, statusCellKey } from 'optimus-ext/status-matrix';

const ROWS = [
  { id: 'api', label: 'Checkout API', hint: 'Payments' },
  { id: 'web', label: 'Storefront', hint: 'Web' },
  { id: 'search', label: 'Search', hint: 'Discovery' },
];
const COLUMNS = [
  { id: 'dev', label: 'Dev', hint: '2 differ' },
  { id: 'staging', label: 'Staging', hint: 'baseline' },
  { id: 'prod', label: 'Production', hint: '1 differs' },
];
const LEGEND: readonly StatusMatrixLegend[] = [
  { id: 'ok', label: 'Running', severity: 'success' },
  { id: 'rolling', label: 'Rolling out', severity: 'info' },
  { id: 'back', label: 'Rolled back', severity: 'warn' },
  { id: 'failed', label: 'Failed', severity: 'danger' },
  { id: 'none', label: 'Not deployed', severity: 'secondary' },
];
const CELLS = new Map<string, StatusMatrixCell>([
  [statusCellKey('api', 'dev'), { status: 'rolling', text: 'v2.5.0-rc1', marked: true }],
  [statusCellKey('api', 'staging'), { status: 'ok', text: 'v2.4.1' }],
  [statusCellKey('api', 'prod'), { status: 'ok', text: 'v2.4.1', detail: 'Rolled out on Monday' }],
  [statusCellKey('web', 'dev'), { status: 'ok', text: 'v8.1.0', marked: true }],
  [statusCellKey('web', 'staging'), { status: 'ok', text: 'v8.0.3' }],
  [statusCellKey('web', 'prod'), { status: 'back', text: 'v8.0.2', marked: true, detail: 'Rolled back from v8.0.3' }],
  [statusCellKey('search', 'dev'), { status: 'failed', text: 'v1.9.0' }],
  [statusCellKey('search', 'staging'), { status: 'ok', text: 'v1.9.0' }],
]);

/**
 * Basic
 * Rows against columns, a glyph and a value in every cell, a legend. A cell without data is dimmed.
 */
@Component({
  selector: 'ox-demo-status-matrix-basic',
  imports: [OxStatusMatrix],
  template: `<ox-status-matrix [rows]="rows" [columns]="columns" [cells]="cells" [legend]="legend" corner="Service" />`,
})
export class StatusMatrixBasicDemo {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly cells = CELLS;
  readonly legend = LEGEND;
}

/**
 * Selection and keys
 * One tab stop for the whole grid: the arrow keys move, Home and End jump along the row, Enter or Space picks. `selected` is two-way and `onSelect` reports the cell.
 */
@Component({
  selector: 'ox-demo-status-matrix-selection',
  imports: [OxStatusMatrix],
  template: `
    <ox-status-matrix [rows]="rows" [columns]="columns" [cells]="cells" [legend]="legend" corner="Service" [(selected)]="selected" (onSelect)="last.set($event.rowId + ' in ' + $event.columnId)" />
    <p>Picked: {{ last() ?? 'nothing yet' }}</p>
  `,
})
export class StatusMatrixSelectionDemo {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly cells = CELLS;
  readonly legend = LEGEND;
  readonly selected = signal<string | null>(statusCellKey('api', 'prod'));
  readonly last = signal<string | null>(null);
}

/**
 * Template
 * `oxStatusCell` draws what is in a cell and `oxStatusIcon` the glyph of a severity (also in the legend); the button, its spoken name and its keys stay.
 */
@Component({
  selector: 'ox-demo-status-matrix-template',
  imports: [OxStatusMatrix, OxStatusCell, OxStatusIcon],
  template: `
    <ox-status-matrix [rows]="rows" [columns]="columns" [cells]="cells" [legend]="legend" corner="Service">
      <ng-template oxStatusIcon let-severity let-legend="legend">{{ glyphs[severity] }}</ng-template>
      <ng-template oxStatusCell let-view>
        <strong>{{ view.text ?? '-' }}</strong>
        <small>{{ view.status }}</small>
      </ng-template>
    </ox-status-matrix>
  `,
})
export class StatusMatrixTemplateDemo {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly cells = CELLS;
  readonly legend = LEGEND;
  readonly glyphs = { success: '✓', info: 'i', warn: '!', danger: '✗', secondary: '–' };
}
