import { Component } from '@angular/core';
import { OxPivot, pivot } from 'optimus-ext/pivot';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const PASSENGERS: Readonly<Record<string, readonly number[]>> = {
  Vlieland: [620, 590, 710, 840, 1240],
  Terschelling: [1490, 1380, 1520, 1700, 2340],
  Ameland: [930, 880, 1050, 1100, 1310],
};
const SAILINGS = Object.entries(PASSENGERS).flatMap(([line, counts]) => counts.map((passengers, i) => ({ line, day: DAYS[i], passengers })));

@Component({
  selector: 'sc-scene-pivot',
  imports: [OxPivot],
  template: `<ox-pivot [result]="result" rowHeader="Line" ariaLabel="Passengers by line and day" locale="en" />`,
})
export class PivotScene {
  readonly result = pivot(SAILINGS, {
    row: (sailing) => sailing.line,
    column: (sailing) => sailing.day,
    value: (sailing) => sailing.passengers,
    aggregate: 'sum',
    columnOrder: DAYS,
  });
}
