import { Component, signal } from '@angular/core';
import { OxTimeRange, presetRange, type TimeRange } from 'optimus-ext/time-range';

/**
 * Basic
 * Controlled: `value` in, `onChange` out. The panel offers quick ranges and a custom from and to, with the time zone on screen.
 */
@Component({
  selector: 'ox-demo-time-range-basic',
  imports: [OxTimeRange],
  template: `<ox-time-range [value]="range()" (onChange)="range.set($event)" />`,
})
export class TimeRangeBasicDemo {
  readonly range = signal<TimeRange>(presetRange('1h', 'Europe/Amsterdam'));
}

/**
 * Presets and language
 * `presets` picks and orders the quick ranges, `locale` sets the language of the dates, and `disabled` turns the button off.
 */
@Component({
  selector: 'ox-demo-time-range-presets',
  imports: [OxTimeRange],
  template: `
    <ox-time-range [value]="range()" [presets]="['1h', '24h', '7d']" locale="nl" (onChange)="range.set($event)" />
    <ox-time-range [value]="range()" disabled />
  `,
})
export class TimeRangePresetsDemo {
  readonly range = signal<TimeRange>(presetRange('24h', 'Europe/Amsterdam'));
}
