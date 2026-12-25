import { Component, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { clock, toDate } from './words';

/** A time of day as `14:30`: type it, or pick it. */
@Component({
  selector: 'ox-trips-time-field',
  imports: [DatePicker, FormsModule],
  template: `<p-datepicker fluid appendTo="body" hourFormat="24" [timeOnly]="true" [stepMinute]="5" [showClear]="clearable() && !!time()" [inputId]="inputId()" [placeholder]="placeholder()" [disabled]="disabled()" [ngModel]="date()" [ngModelOptions]="{ standalone: true, updateOn: 'blur' }" (ngModelChange)="set($event)" />`,
  styles: `:host { display: block; min-width: 0; } p-datepicker { width: 100%; }`,
})
export class TimeField {
  readonly inputId = input.required<string>();
  readonly time = model<string | null>(null);
  readonly placeholder = input('');
  readonly disabled = input(false);
  readonly clearable = input(false);
  protected readonly date = computed(() => (this.time() ? toDate(`2020-01-01T${this.time()}`) : null));

  protected set(date: Date | null): void {
    this.time.set(date ? clock(date) : null);
  }
}
