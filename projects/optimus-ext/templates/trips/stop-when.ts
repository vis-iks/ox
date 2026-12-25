import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { OxDurationInput } from 'optimus-ext/duration-input';
import { LOOK } from './look';
import type { Stop, Trip } from './model';
import { Plan } from './plan';
import { TimeField } from './time-field';
import { Trips } from './trips';
import { dayName } from './words';

/** The day, the time and how long, of a stop in the plan. Each change is in the plan at once. */
@Component({
  selector: 'ox-trips-stop-when',
  imports: [FormsModule, OxDurationInput, Select, TimeField],
  template: `
    <div class="fields">
      <div class="field day"><label for="trips-when-day">Day</label><p-select inputId="trips-when-day" fluid appendTo="body" optionLabel="name" optionValue="id" scrollHeight="18rem" [disabled]="!!stop().booking" [options]="$any(places())" [ngModel]="stop().where" (ngModelChange)="plan.moveTo(stop().id, $event)" /></div>
      @if (dated()) {
        <div class="field"><label for="trips-when-at">Agreed time</label>
          <ox-trips-time-field inputId="trips-when-at" placeholder="None" [clearable]="true" [disabled]="!!stop().booking" [time]="stop().at" (timeChange)="plan.update(stop().id, { at: $event })" />
        </div>
      }
      <div class="field"><label for="trips-when-long">How long</label><ox-duration-input inputId="trips-when-long" locale="en" [disabled]="moving()" [ngModel]="stop().minutes * 60" (ngModelChange)="stay($event)" /></div>
    </div>
    @if (dated() && !stop().at && !stop().booking) { <p class="muted small">Without an agreed time you get there when you are done with what comes before.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.5rem; container-type: inline-size; }
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
    .day { grid-column: 1 / -1; }
    ox-duration-input { display: grid; }
  `],
})
export class StopWhen {
  protected readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  readonly stop = input.required<Stop>();
  protected readonly dated = computed(() => /^\d/.test(this.stop().where));
  /** How long a journey takes is not yours to say. */
  protected readonly moving = computed(() => { const { booking, part } = this.stop(); return !!booking && !!part; });
  protected readonly places = computed(() => [...this.trips.days().map((day) => ({ id: day, name: [dayName(day), this.trip().names[day]].filter(Boolean).join(', ') })), ...this.trip().lists]);

  protected stay(seconds: number | null): void {
    if (seconds !== null && seconds >= 0) this.plan.update(this.stop().id, { minutes: Math.round(seconds / 60) });
  }
}
