import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxDatetimePicker, OxDatetimePickerValue } from 'optimus-ext/datetime-picker';

/**
 * Basic
 * One field for a day and a time. The value is `YYYY-MM-DDTHH:mm` in and out, `null` when empty. A form control.
 */
@Component({
  selector: 'ox-demo-datetime-picker-basic',
  imports: [OxDatetimePicker, FormsModule],
  template: `
    <ox-datetime-picker [(ngModel)]="start" ariaLabel="Start" />
    <p>Value: {{ start() ?? '–' }}</p>
  `,
})
export class DatetimePickerBasicDemo {
  readonly start = signal<string | null>('2026-10-27T14:30');
}

/**
 * Limits
 * `min` and `max` grey out days and times outside them, and a pick outside moves to the nearest allowed moment. `minuteStep` sets the minute list.
 */
@Component({
  selector: 'ox-demo-datetime-picker-limits',
  imports: [OxDatetimePicker, FormsModule],
  template: `<ox-datetime-picker [(ngModel)]="slot" min="2026-10-27T09:00" max="2026-11-03T17:30" [minuteStep]="15" [clearable]="false" ariaLabel="Appointment" />`,
})
export class DatetimePickerLimitsDemo {
  readonly slot = signal<string | null>('2026-10-28T10:15');
}

/**
 * Value slot
 * `oxDatetimePickerValue` draws the value in the field, with the value in words already made.
 */
@Component({
  selector: 'ox-demo-datetime-picker-slot',
  imports: [OxDatetimePicker, OxDatetimePickerValue, FormsModule],
  template: `
    <ox-datetime-picker [(ngModel)]="start" ariaLabel="Starts">
      <ng-template oxDatetimePickerValue let-text let-value="value"><strong>{{ value.slice(11) }}</strong> on {{ text }}</ng-template>
    </ox-datetime-picker>
  `,
})
export class DatetimePickerSlotDemo {
  readonly start = signal<string | null>('2026-10-27T14:30');
}
