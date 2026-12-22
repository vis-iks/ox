import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { OxDurationInput } from 'optimus-ext/duration-input';

/**
 * Basic
 * A box that reads `1h 30m`, `90 min` or `1:30` and keeps the length in seconds; on blur the text is written back in one format.
 */
@Component({
  selector: 'ox-demo-duration-input-basic',
  imports: [OxDurationInput, FormsModule],
  template: `
    <ox-duration-input [(ngModel)]="seconds" ariaLabel="First response within" placeholder="1h 30m" />
    <p>{{ seconds() }} seconds</p>
  `,
})
export class DurationInputBasicDemo {
  readonly seconds = signal<number | null>(5400);
}

/**
 * Long format
 * `format="long"` writes the value as words in `locale`: `1 hour, 30 minutes`.
 */
@Component({
  selector: 'ox-demo-duration-input-long',
  imports: [OxDurationInput, FormsModule],
  template: `<ox-duration-input [(ngModel)]="seconds" format="long" locale="en" ariaLabel="Resolution time" />`,
})
export class DurationInputLongDemo {
  readonly seconds = signal<number | null>(93_600);
}

/**
 * Reactive form
 * It is a form control. Text that cannot be read shows a message and leaves the control's value as it was; an emptied box sets `null`.
 */
@Component({
  selector: 'ox-demo-duration-input-form',
  imports: [OxDurationInput, ReactiveFormsModule],
  template: `
    <ox-duration-input [formControl]="control" ariaLabel="Estimate" />
    <p>{{ control.valid ? 'Valid' : 'Required' }}: {{ control.value }}</p>
  `,
})
export class DurationInputFormDemo {
  readonly control = new FormControl<number | null>(3600, Validators.required);
}
