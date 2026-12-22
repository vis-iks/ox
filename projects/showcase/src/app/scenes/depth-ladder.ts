import { Component } from '@angular/core';
import { type DepthLevel, OxDepthLadder } from 'optimus-ext/depth-ladder';

/** Shore power for tomorrow at noon: what sellers ask and buyers bid, in euro per MWh. */
@Component({
  selector: 'sc-scene-depth-ladder',
  imports: [OxDepthLadder],
  template: `
    <ox-depth-ladder [upper]="asks" [lower]="bids" [levels]="4" upperLabel="Sell" lowerLabel="Buy" valueHeader="€/MWh" sizeHeader="MWh" label="Power for tomorrow, 12:00" locale="en" />
  `,
})
export class DepthLadderScene {
  readonly asks: readonly DepthLevel[] = [
    { value: 84.6, size: 18 },
    { value: 84.2, size: 9 },
    { value: 83.9, size: 12 },
    { value: 83.7, size: 4 },
  ];
  readonly bids: readonly DepthLevel[] = [
    { value: 83.4, size: 6 },
    { value: 83.1, size: 14 },
    { value: 82.8, size: 8 },
    { value: 82.5, size: 21 },
  ];
}
