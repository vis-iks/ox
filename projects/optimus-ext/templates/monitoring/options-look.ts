import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { LOOK } from './look';
import type { Options, PanelKind } from './model';
import { REDUCES } from './units';

const COMPARES = [{ id: null, name: 'Nothing' }, { id: '1h', name: 'An hour ago' }, { id: '1d', name: 'Yesterday' }, { id: '7d', name: 'A week ago' }];

/** How a panel draws its numbers. Only what matters for its kind is there. */
@Component({
  selector: 'ox-monitoring-look-options',
  imports: [FormsModule, InputNumber, MultiSelect, Select, SelectButton, ToggleSwitch],
  template: `
    @let own = options();
    @if (kind() === 'lines') {
      <div class="field"><span class="label">Drawn as</span><p-selectbutton size="small" ariaLabel="Drawn as" [options]="draws" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="own.draw" (ngModelChange)="change.emit({ draw: $event })" /></div>
      <label class="switch"><span>On top of each other</span><p-toggleswitch [ngModel]="own.stack" (ngModelChange)="change.emit({ stack: $event })" /></label>
      <div class="field"><span class="label">Legend</span><p-selectbutton size="small" ariaLabel="Legend" [options]="legends" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="own.legend" (ngModelChange)="change.emit({ legend: $event })" /></div>
      @if (own.legend !== 'off') { <div class="field"><label for="monitoring-legend-shows">In the legend</label><p-multiselect inputId="monitoring-legend-shows" size="small" fluid appendTo="body" placeholder="Only the names" optionLabel="name" optionValue="id" [showHeader]="false" [options]="reduces" [ngModel]="own.legendShows" (ngModelChange)="change.emit({ legendShows: $event ?? [] })" /></div> }
    } @else {
      <div class="field"><label for="monitoring-reduce">Out of all moments, take</label><p-select inputId="monitoring-reduce" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="reduces" [ngModel]="own.reduce" (ngModelChange)="change.emit({ reduce: $event })" /></div>
    }
    @if (kind() === 'number' || kind() === 'table') { <label class="switch"><span>{{ kind() === 'number' ? 'Line behind the number' : 'Line in each row' }}</span><p-toggleswitch [ngModel]="own.trend" (ngModelChange)="change.emit({ trend: $event })" /></label> }
    @if (kind() === 'number') { <div class="field"><label for="monitoring-compare">Compare with</label><p-select inputId="monitoring-compare" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="compares" [ngModel]="own.compare" (ngModelChange)="change.emit({ compare: $event })" /></div> }
    @if (ranged()) {
      <div class="pair">
        @if (kind() !== 'bars') { <div class="field"><label for="monitoring-min">Lowest</label><p-inputnumber inputId="monitoring-min" size="small" fluid placeholder="By itself" [maxFractionDigits]="6" [ngModel]="own.min" (ngModelChange)="change.emit({ min: $event ?? null })" /></div> }
        <div class="field"><label for="monitoring-max">Highest</label><p-inputnumber inputId="monitoring-max" size="small" fluid placeholder="By itself" [maxFractionDigits]="6" [ngModel]="own.max" (ngModelChange)="change.emit({ max: $event ?? null })" /></div>
      </div>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.875rem; }
    .switch { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font-size: 0.875rem; font-weight: 500; cursor: pointer; }
    .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
  `],
})
export class LookOptions {
  readonly options = input.required<Options>();
  readonly kind = input.required<PanelKind>();
  readonly change = output<Partial<Options>>();
  protected readonly draws = [{ id: 'line', name: 'Line' }, { id: 'area', name: 'Area' }, { id: 'bars', name: 'Bars' }];
  protected readonly legends = [{ id: 'off', name: 'No' }, { id: 'list', name: 'List' }, { id: 'table', name: 'Table' }];
  protected readonly reduces = [...REDUCES];
  protected readonly compares = COMPARES;
  protected readonly ranged = computed(() => ['lines', 'gauge', 'bars'].includes(this.kind()));
}
