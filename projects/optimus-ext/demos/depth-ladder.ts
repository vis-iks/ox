import { Component, signal } from '@angular/core';
import { type DepthLevel, OxDepthLadder } from 'optimus-ext/depth-ladder';

const ASKS: readonly DepthLevel[] = [
  { value: 101.4, size: 3 },
  { value: 101.2, size: 5 },
  { value: 101.1, size: 12 },
];
const BIDS: readonly DepthLevel[] = [
  { value: 100.9, size: 8 },
  { value: 100.8, size: 4 },
  { value: 100.5, size: 20 },
];

/**
 * Basic
 * Two sides of a book around the spread: the upper side with the lowest value nearest, the lower with the highest, each row with its size and running total.
 */
@Component({
  selector: 'ox-demo-depth-ladder-basic',
  imports: [OxDepthLadder],
  template: `<ox-depth-ladder [upper]="asks" [lower]="bids" [levels]="3" locale="en" />`,
})
export class DepthLadderBasicDemo {
  readonly asks = ASKS;
  readonly bids = BIDS;
}

/**
 * Selection
 * A pressed row emits `onSelect` with its value; pass it back as `selected` to mark the row.
 */
@Component({
  selector: 'ox-demo-depth-ladder-selection',
  imports: [OxDepthLadder],
  template: `
    <ox-depth-ladder [upper]="asks" [lower]="bids" [selected]="picked()" (onSelect)="picked.set($event)" locale="en" />
    <p>Picked: {{ picked() ?? 'none' }}</p>
  `,
})
export class DepthLadderSelectionDemo {
  readonly asks = ASKS;
  readonly bids = BIDS;
  readonly picked = signal<number | null>(101.1);
}

/**
 * Names and formats
 * Your own side names, headers, severities and number formats, for another domain than a price book.
 */
@Component({
  selector: 'ox-demo-depth-ladder-labels',
  imports: [OxDepthLadder],
  template: `
    <ox-depth-ladder
      [upper]="asks"
      [lower]="bids"
      upperLabel="Sell"
      lowerLabel="Buy"
      valueHeader="Price"
      sizeHeader="Lots"
      totalHeader="Cumulative"
      upperSeverity="warn"
      lowerSeverity="primary"
      spreadNote="Simulated"
      [valueFormatter]="euro"
      label="Order book"
    />
  `,
})
export class DepthLadderLabelsDemo {
  readonly asks = ASKS;
  readonly bids = BIDS;
  readonly euro = (value: number): string => `€${value.toFixed(2)}`;
}
