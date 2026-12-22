import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePicker } from '@openng/optimus-ui/datepicker';

@Component({
  selector: 'sc-scene-p-datepicker',
  imports: [DatePicker, FormsModule],
  template: `
    <p-datepicker [(ngModel)]="days" selectionMode="range" [inline]="true" ariaLabel="Days away" fluid />
  `,
})
export class DatepickerScene {
  readonly days = signal([new Date(2026, 9, 12), new Date(2026, 9, 16)]);
}
