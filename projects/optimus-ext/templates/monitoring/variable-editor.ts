import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { LOOK } from './look';
import { METRICS, labelNamesOf, metricOf } from './metrics';
import type { Variable } from './model';
import { ALL, choicesOf, troubleOf } from './variables';

const KINDS = [{ id: 'label', name: 'From the numbers' }, { id: 'list', name: 'A list of your own' }, { id: 'text', name: 'Whatever is typed' }];
const NEW: Variable = { name: '', label: '', kind: 'label', metric: 'http_requests_total', from: 'service', list: [], many: true, all: true, value: [ALL] };

/** One variable: its name, and where its values come from, with the values it gives. */
@Component({
  selector: 'ox-monitoring-variable-editor',
  imports: [Button, Checkbox, FormsModule, InputText, Select, SelectButton],
  template: `
    @let one = own();
    <form class="stack" (ngSubmit)="save()">
      <div class="two">
        <div class="field"><label for="monitoring-variable-name">Name in a query</label><input pInputText id="monitoring-variable-name" name="name" autocomplete="off" placeholder="service" [ngModel]="one.name" (ngModelChange)="set({ name: $event.trim() })" /></div>
        <div class="field"><label for="monitoring-variable-label">Name on the screen</label><input pInputText id="monitoring-variable-label" name="label" autocomplete="off" placeholder="Service" [ngModel]="one.label" (ngModelChange)="set({ label: $event })" /></div>
      </div>
      <p-selectbutton name="kind" [options]="kinds" optionLabel="name" optionValue="id" [allowEmpty]="false" ariaLabel="Where its values come from" [ngModel]="one.kind" (ngModelChange)="set({ kind: $event, value: $event === 'label' ? [all] : [] })" />
      @switch (one.kind) {
        @case ('label') {
          <div class="two">
            <div class="field"><label for="monitoring-variable-metric">Metric</label><p-select inputId="monitoring-variable-metric" name="metric" fluid appendTo="body" [filter]="true" optionLabel="name" optionValue="name" [options]="metrics" [ngModel]="one.metric" (ngModelChange)="setMetric($event)" /></div>
            <div class="field"><label for="monitoring-variable-from">Label</label><p-select inputId="monitoring-variable-from" name="from" fluid appendTo="body" [options]="labels()" [ngModel]="one.from" (ngModelChange)="set({ from: $event })" /></div>
          </div>
        }
        @case ('list') { <div class="field"><label for="monitoring-variable-list">Values, with a comma between them</label><input pInputText id="monitoring-variable-list" name="list" autocomplete="off" placeholder="5m, 1h, 1d" [ngModel]="listed()" (ngModelChange)="setList($event)" /></div> }
        @default { <div class="field"><label for="monitoring-variable-text">Starts with</label><input pInputText id="monitoring-variable-text" name="text" autocomplete="off" [ngModel]="one.value[0] ?? ''" (ngModelChange)="set({ value: [$event] })" /></div> }
      }
      @if (one.kind !== 'text') {
        <div class="line wrap checks">
          <label class="line"><p-checkbox [binary]="true" name="many" [ngModel]="one.many" (ngModelChange)="set({ many: $event })" />Several at a time</label>
          <label class="line"><p-checkbox [binary]="true" name="all" [ngModel]="one.all" (ngModelChange)="set({ all: $event, value: $event ? [all] : [] })" />Offer “All of them”</label>
        </div>
        <p class="small muted">@if (values().length) { Gives {{ values().slice(0, 8).join(', ') }}{{ values().length > 8 ? ' and ' + (values().length - 8) + ' more' : '' }} } @else { Gives nothing yet }</p>
      }
      <div class="line"><p-button type="submit" size="small" [label]="variable() ? 'Apply' : 'Add the variable'" [disabled]="!!trouble()" /><p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="closed.emit()" />@if (trouble() && one.name) { <span class="small bad" role="status">{{ trouble() }}</span> }</div>
    </form>
  `,
  styles: [LOOK, `label.line { cursor: pointer; } .checks { gap: 0.5rem 1.5rem; }`],
})
export class VariableEditor {
  /** The one to change; without it a new one is made. */
  readonly variable = input<Variable | null>(null);
  readonly others = input<readonly Variable[]>([]);
  readonly saved = output<Variable>();
  readonly closed = output<void>();
  protected readonly kinds = KINDS;
  protected readonly metrics = METRICS.map(({ name }) => ({ name }));
  protected readonly all = ALL;
  protected readonly own = linkedSignal<Variable>(() => this.variable() ?? NEW);
  protected readonly labels = computed(() => [...labelNamesOf(metricOf(this.own().metric)!)]);
  protected readonly listed = linkedSignal(() => (this.variable()?.list ?? []).join(', '));
  protected readonly values = computed(() => choicesOf(this.own()));
  protected readonly trouble = computed(() => troubleOf(this.own(), this.others()));

  protected set(patch: Partial<Variable>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected setMetric(metric: string): void {
    const labels = labelNamesOf(metricOf(metric)!);
    this.set({ metric, from: labels.includes(this.own().from) ? this.own().from : (labels[0] ?? ''), value: this.own().all ? [ALL] : [] });
  }
  protected setList(text: string): void {
    this.listed.set(text);
    this.set({ list: [...new Set(text.split(',').map((own) => own.trim()).filter(Boolean))] });
  }
  protected save(): void {
    if (!this.trouble()) this.saved.emit({ ...this.own(), label: this.own().label.trim() || this.own().name });
  }
}
