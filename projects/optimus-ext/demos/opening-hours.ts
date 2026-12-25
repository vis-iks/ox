import { Component } from '@angular/core';
import { type OpeningException, type OpeningSpan, OxOpeningHours } from 'optimus-ext/opening-hours';

const MUSEUM: readonly OpeningSpan[] = [
  { days: [2, 3, 4, 6, 0], from: '10:00', to: '18:00' },
  { days: [5], from: '10:00', to: '21:00' },
];
/** Closed for lunch, and on Sunday. */
const SHOP: readonly OpeningSpan[] = [
  { days: [1, 2, 3, 4, 5], from: '09:00', to: '12:30' },
  { days: [1, 2, 3, 4, 5], from: '13:30', to: '18:00' },
  { days: [6], from: '09:00', to: '16:00' },
];
/** A time before `from` is after midnight. */
const BAR: readonly OpeningSpan[] = [{ days: [4, 5, 6], from: '18:00', to: '02:00' }];

/**
 * Basic
 * Open or closed now, and until when. Press the line for the hours of every day; today stands out.
 */
@Component({
  selector: 'ox-demo-opening-hours-basic',
  imports: [OxOpeningHours],
  template: `<ox-opening-hours [hours]="museum" [expanded]="true" />`,
})
export class OpeningHoursBasicDemo {
  readonly museum = MUSEUM;
}

/**
 * Breaks and nights
 * A shop that closes at noon, and a bar that goes on after midnight. `now` looks at another moment than this one.
 */
@Component({
  selector: 'ox-demo-opening-hours-breaks',
  imports: [OxOpeningHours],
  styles: `:host { display: grid; gap: 1rem; } strong { display: block; margin-bottom: 0.25rem; }`,
  template: `
    <div><strong>The shop, on Monday at 12:45</strong><ox-opening-hours [hours]="shop" [now]="noon" /></div>
    <div><strong>The bar, on Saturday at 01:15</strong><ox-opening-hours [hours]="bar" [now]="night" /></div>
  `,
})
export class OpeningHoursBreaksDemo {
  readonly shop = SHOP;
  readonly bar = BAR;
  readonly noon = new Date(2026, 9, 5, 12, 45);
  readonly night = new Date(2026, 9, 10, 1, 15);
}

/**
 * Holidays
 * `exceptions` are the days that differ: closed, or other hours. Without `collapsible` it is text and no button.
 */
@Component({
  selector: 'ox-demo-opening-hours-holidays',
  imports: [OxOpeningHours],
  template: `<ox-opening-hours [hours]="museum" [exceptions]="holidays" [now]="christmas" [collapsible]="false" />`,
})
export class OpeningHoursHolidaysDemo {
  readonly museum = MUSEUM;
  readonly holidays: readonly OpeningException[] = [
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2026-12-31', spans: [{ from: '10:00', to: '15:00' }] },
  ];
  readonly christmas = new Date(2026, 11, 25, 11, 0);
}
