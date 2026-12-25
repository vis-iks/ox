import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { LOOK } from './look';
import type { Options, Threshold, Tone } from './model';
import { ToneSelect } from './tone-select';
import { format } from './units';

/** From which value something is good, needs care, or is bad. */
@Component({
  selector: 'ox-monitoring-limits',
  imports: [Button, FormsModule, InputNumber, SelectButton, ToneSelect],
  template: `
    <ul>
      <li><ox-monitoring-tone label="What it means below the first limit" [tone]="options().base" (toneChange)="change.emit({ base: $event })" /><span class="muted small">to begin with</span></li>
      @for (own of options().thresholds; track $index) {
        <li>
          <ox-monitoring-tone [label]="'What limit ' + ($index + 1) + ' means'" [tone]="own.tone" (toneChange)="set($index, { tone: $event })" />
          <span class="muted small">from</span>
          <p-inputnumber fluid size="small" [ariaLabel]="'Limit ' + ($index + 1) + ', ' + say(own.from)" [maxFractionDigits]="6" [ngModel]="own.from" (ngModelChange)="set($index, { from: $event ?? 0 })" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove limit ' + ($index + 1)" (onClick)="set($index, null)" />
        </li>
      }
    </ul>
    <div><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a limit" (onClick)="add()" /></div>
    @if (onChart() && options().thresholds.length) { <div class="field"><span class="label">On the chart</span><p-selectbutton size="small" [options]="styles" optionLabel="name" optionValue="id" [allowEmpty]="false" ariaLabel="How limits are drawn" [ngModel]="options().limits" (ngModelChange)="change.emit({ limits: $event })" /></div> }
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.5rem; }
    ul { display: grid; gap: 0.375rem; }
    li { display: flex; align-items: center; gap: 0.5rem; }
    p-inputnumber { flex: 1; min-width: 0; }
  `],
})
export class LimitOptions {
  readonly options = input.required<Options>();
  /** A chart can draw them too. */
  readonly onChart = input(false);
  readonly change = output<Partial<Options>>();
  protected readonly styles = [{ id: 'off', name: 'No' }, { id: 'line', name: 'Line' }, { id: 'area', name: 'Band' }];

  protected say(value: number): string {
    return format(value, this.options().unit);
  }
  protected set(at: number, patch: Partial<Threshold> | null): void {
    this.change.emit({ thresholds: this.options().thresholds.flatMap((own, one) => (one !== at ? [own] : patch ? [{ ...own, ...patch }] : [])) });
  }
  protected add(): void {
    const last = this.options().thresholds.at(-1);
    const tone: Tone = !last ? 'warn' : 'bad';
    this.change.emit({ thresholds: [...this.options().thresholds, { from: last ? last.from * 2 || 10 : 80, tone }], ...(this.options().base === 'none' && !last ? { base: 'good' as const } : {}) });
  }
}
