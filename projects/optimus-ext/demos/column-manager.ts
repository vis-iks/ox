import { Component, signal } from '@angular/core';
import { OxColumnManager, OxColumnManagerLabel, type ColumnManagerItem } from 'optimus-ext/column-manager';

const COLUMNS: readonly ColumnManagerItem[] = [
  { id: 'name', label: 'Name', visible: true, locked: true },
  { id: 'status', label: 'Status', visible: true },
  { id: 'owner', label: 'Owner', visible: true },
  { id: 'updated', label: 'Updated', visible: false },
  { id: 'size', label: 'Size', visible: false },
];

/**
 * Basic
 * Show and hide with the checkboxes; move with the buttons, by dragging the handle, or with Alt+Arrow on a row. The last shown column and a locked one stay.
 */
@Component({
  selector: 'ox-demo-column-manager-basic',
  imports: [OxColumnManager],
  template: `
    <ox-column-manager [columns]="columns()" (onChange)="columns.set($event.columns)" (onReset)="columns.set(defaults)" />
    <p>Shown: {{ shown() }}</p>
  `,
})
export class ColumnManagerBasicDemo {
  readonly defaults = COLUMNS;
  readonly columns = signal(COLUMNS);
  readonly shown = () =>
    this.columns()
      .filter((column) => column.visible)
      .map((column) => column.label)
      .join(', ');
}

/**
 * Label slot
 * `oxColumnManagerLabel` draws a column's name your way, here with its type; `resettable` turns the reset button off.
 */
@Component({
  selector: 'ox-demo-column-manager-label',
  imports: [OxColumnManager, OxColumnManagerLabel],
  template: `
    <ox-column-manager [columns]="columns()" [resettable]="false" (onChange)="columns.set($event.columns)">
      <ng-template oxColumnManagerLabel let-column let-index="index">{{ column.label }} <small>(column {{ index + 1 }})</small></ng-template>
    </ox-column-manager>
  `,
})
export class ColumnManagerLabelDemo {
  readonly columns = signal(COLUMNS);
}
