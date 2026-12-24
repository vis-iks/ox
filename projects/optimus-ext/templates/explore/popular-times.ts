import { Component, computed, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { DAY_NAMES, type Week, busyHours, busyText, clock } from './hours';
import { LOOK } from './look';

/** How busy it usually is, hour by hour, for a day of the week. Press an hour to read it. */
@Component({
  selector: 'ox-explore-popular-times',
  imports: [FormsModule, Select],
  template: `
    <div class="line between">
      <h3>Popular times</h3>
      <p-select size="small" ariaLabel="Day" [options]="days" optionLabel="label" optionValue="value" [ngModel]="day()" (ngModelChange)="day.set($event)" />
    </div>
    @if (bars().length) {
      <span class="muted" role="status">{{ said() }}</span>
      <div class="bars">
        @for (bar of bars(); track bar.hour) {
          <button type="button" [class.now]="bar.hour === picked()" [attr.aria-label]="bar.text" [attr.aria-pressed]="bar.hour === picked()" (click)="picked.set(bar.hour)" (mouseenter)="picked.set(bar.hour)" (mouseleave)="picked.set(hour())"><span [style.height.%]="bar.share * 100"></span></button>
        }
      </div>
      <div class="hours muted" aria-hidden="true">
        @for (bar of bars(); track bar.hour) {
          <span>{{ $index % 3 === 0 ? bar.label : '' }}</span>
        }
      </div>
    } @else {
      <span class="muted">Closed on this day.</span>
    }
  `,
  styles: [LOOK, `
    h3 { margin: 0; }
    .bars, .hours { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 2px; }
    .bars { height: 5rem; border-bottom: 1px solid var(--p-content-border-color); }
    .bars button { display: flex; align-items: flex-end; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; cursor: pointer; }
    .bars button:focus-visible { outline: 2px solid var(--p-primary-color); }
    .bars span { width: 100%; min-height: 2px; border-radius: var(--p-border-radius-sm) var(--p-border-radius-sm) 0 0; background: color-mix(in srgb, var(--p-primary-color) 40%, var(--p-content-background)); }
    .bars .now span { background: var(--p-primary-color); }
    .hours { margin-top: -0.5rem; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
    .hours span { overflow: visible; white-space: nowrap; }
  `],
})
export class PopularTimes {
  readonly week = input.required<Week>();
  readonly peak = input.required<number>();
  readonly now = input.required<Date>();
  protected readonly days = [1, 2, 3, 4, 5, 6, 0].map((value) => ({ value, label: DAY_NAMES[value] }));
  protected readonly day = linkedSignal(() => this.now().getDay());
  protected readonly hour = computed(() => (this.day() === this.now().getDay() ? this.now().getHours() : this.peak()));
  protected readonly picked = linkedSignal(() => this.hour());
  protected readonly bars = computed(() => busyHours(this.week(), this.peak(), this.day()).map(({ hour, share }) => ({ hour, share, label: clock(hour * 60).slice(0, 2), text: `${clock(hour * 60)}: ${busyText(share)}` })));
  protected readonly said = computed(() => this.bars().find((bar) => bar.hour === this.picked())?.text ?? 'Closed at this hour');
}
