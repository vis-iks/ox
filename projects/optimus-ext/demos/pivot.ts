import { Component, signal } from '@angular/core';
import { OxPivot, type PivotCell, pivot } from 'optimus-ext/pivot';

const SALES = [
  { region: 'North', quarter: 'Q1', amount: 100 },
  { region: 'North', quarter: 'Q2', amount: 300 },
  { region: 'South', quarter: 'Q1', amount: 200 },
  { region: 'South', quarter: 'Q2', amount: 1500 },
  { region: 'West', quarter: 'Q1', amount: 640 },
  { region: 'West', quarter: 'Q3', amount: 410 },
];
const RESULT = pivot(SALES, { row: (sale) => sale.region, column: (sale) => sale.quarter, value: (sale) => sale.amount, aggregate: 'sum' });

/**
 * Basic
 * `pivot()` turns records into a crosstab and `ox-pivot` draws it with totals and a heat shade; the number is always printed.
 */
@Component({
  selector: 'ox-demo-pivot-basic',
  imports: [OxPivot],
  template: `<ox-pivot [result]="result" rowHeader="Region" ariaLabel="Sales by region and quarter" locale="en" />`,
})
export class PivotBasicDemo {
  readonly result = RESULT;
}

/**
 * Drilling down
 * A cell is a button: `cellSelected` gives its keys for the page to show the records, and `selected` marks it.
 */
@Component({
  selector: 'ox-demo-pivot-drill',
  imports: [OxPivot],
  template: `
    <ox-pivot [result]="result" rowHeader="Region" ariaLabel="Sales by region and quarter" locale="en" [selected]="cell()" (cellSelected)="cell.set($event)" />
    @if (cell(); as c) {
      <p>{{ c.count }} {{ c.count === 1 ? 'record' : 'records' }} in {{ c.row }}, {{ c.column }}</p>
    }
  `,
})
export class PivotDrillDemo {
  readonly result = RESULT;
  readonly cell = signal<PivotCell | null>(null);
}

/**
 * Plain and compact
 * `heat` and `totals` off, `dense` for a wide matrix, and `rowLabel` to show a name instead of a key.
 */
@Component({
  selector: 'ox-demo-pivot-plain',
  imports: [OxPivot],
  template: `<ox-pivot [result]="result" ariaLabel="Sales" locale="en" [heat]="false" [totals]="false" dense [drillable]="false" [rowLabel]="label" />`,
})
export class PivotPlainDemo {
  readonly result = RESULT;
  readonly label = (key: string): string => `${key} region`;
}
