import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { type CheckboxMatrixChange, OxCheckboxMatrix, OxCheckboxMatrixColumn, OxCheckboxMatrixRow, checkboxMatrixKey } from 'optimus-ext/checkbox-matrix';

const ROWS = [
  { id: 'files.read', label: 'Read files', group: 'Files' },
  { id: 'files.write', label: 'Write files', hint: 'Create and change', group: 'Files' },
  { id: 'files.delete', label: 'Delete files', group: 'Files' },
  { id: 'billing.view', label: 'View invoices', group: 'Billing' },
  { id: 'billing.pay', label: 'Pay invoices', group: 'Billing' },
  { id: 'audit', label: 'Read the audit log' },
];
const COLUMNS = [
  { id: 'admin', label: 'Admins' },
  { id: 'editor', label: 'Editors' },
  { id: 'guest', label: 'Guests' },
];
const START = [
  ['files.read', 'admin'],
  ['files.write', 'admin'],
  ['files.delete', 'admin'],
  ['billing.view', 'admin'],
  ['billing.pay', 'admin'],
  ['audit', 'admin'],
  ['files.read', 'editor'],
  ['files.write', 'editor'],
  ['files.read', 'guest'],
].map(([row, column]) => checkboxMatrixKey(row, column));

/**
 * Basic
 * Rows in groups against columns. A group's checkbox ticks the whole group in a column (a dash when only some are ticked); every change comes back through `onChange` and the page updates `checked`.
 */
@Component({
  selector: 'ox-demo-checkbox-matrix-basic',
  imports: [OxCheckboxMatrix],
  template: `<ox-checkbox-matrix [rows]="rows" [columns]="columns" [checked]="checked()" corner="Permission" (onChange)="apply($event)" />`,
})
export class CheckboxMatrixBasicDemo {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly checked = signal<ReadonlySet<string>>(new Set(START));

  apply(changes: readonly CheckboxMatrixChange[]): void {
    const next = new Set(this.checked());
    for (const change of changes) {
      if (change.checked) next.add(checkboxMatrixKey(change.rowId, change.columnId));
      else next.delete(checkboxMatrixKey(change.rowId, change.columnId));
    }
    this.checked.set(next);
  }
}

/**
 * Locked cells
 * `locked` takes cells away with a reason beside a lock; a group's checkbox skips them. `readonly` takes every box away.
 */
@Component({
  selector: 'ox-demo-checkbox-matrix-locked',
  imports: [OxCheckboxMatrix],
  template: `<ox-checkbox-matrix [rows]="rows" [columns]="columns" [checked]="checked()" [locked]="locked" [showCounts]="false" corner="Permission" (onChange)="apply($event)" />`,
})
export class CheckboxMatrixLockedDemo {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly checked = signal<ReadonlySet<string>>(new Set(START));
  readonly locked = new Map([
    [checkboxMatrixKey('files.read', 'admin'), 'Admins always read'],
    [checkboxMatrixKey('audit', 'guest'), 'Fixed by policy'],
  ]);

  apply(changes: readonly CheckboxMatrixChange[]): void {
    const next = new Set(this.checked());
    for (const change of changes) {
      if (change.checked) next.add(checkboxMatrixKey(change.rowId, change.columnId));
      else next.delete(checkboxMatrixKey(change.rowId, change.columnId));
    }
    this.checked.set(next);
  }
}

/**
 * Template
 * `oxCheckboxMatrixRow` draws a row's header and `oxCheckboxMatrixColumn` a column's, with how many rows are ticked; the checkboxes stay.
 */
@Component({
  selector: 'ox-demo-checkbox-matrix-template',
  imports: [OxCheckboxMatrix, OxCheckboxMatrixRow, OxCheckboxMatrixColumn, Tag],
  template: `
    <ox-checkbox-matrix [rows]="rows" [columns]="columns" [checked]="checked" corner="Permission">
      <ng-template oxCheckboxMatrixRow let-row><code>{{ row.id }}</code></ng-template>
      <ng-template oxCheckboxMatrixColumn let-column let-count="count" let-total="total">
        <strong>{{ column.label }}</strong>
        <p-tag [value]="count + '/' + total" [severity]="count === total ? 'success' : 'secondary'" />
      </ng-template>
    </ox-checkbox-matrix>
  `,
})
export class CheckboxMatrixTemplateDemo {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly checked = new Set(START);
}
