import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxItemPicker, OxPickerButton, type PickerItem } from 'optimus-ext/item-picker';
import { Current } from './current';
import type { Variable } from './model';
import { ALL, choicesOf } from './variables';

/** Chooses what a variable stands for. Every panel that uses it changes along. */
@Component({
  selector: 'ox-monitoring-variable',
  imports: [FormsModule, InputText, OxItemPicker, OxPickerButton],
  template: `
    @let own = variable();
    @if (own.kind === 'text') {
      <label><span>{{ own.label }}</span><input pInputText pSize="small" [ngModel]="picked()[0] ?? ''" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="current.pick(own.name, [$event])" (keydown.enter)="$any($event.target).blur()" /></label>
    } @else {
      <ox-item-picker [icon]="null" [label]="own.label" [items]="items()" [multiple]="own.many" [searchable]="items().length > 7" [selected]="picked()" (selectedChange)="pick($event)">
        <ng-template oxPickerButton><span class="label">{{ own.label }}</span><span class="value">{{ text() }}</span><i class="pi pi-chevron-down" aria-hidden="true"></i></ng-template>
      </ox-item-picker>
    }
  `,
  styles: `
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    label { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; }
    label input { width: 9rem; }
    label span, .label { color: var(--p-text-muted-color); white-space: nowrap; }
    .value { overflow: hidden; max-width: 14rem; text-overflow: ellipsis; white-space: nowrap; color: var(--p-text-color); font-weight: 500; }
    i { color: var(--p-text-muted-color); font-size: 0.75rem; }
  `,
})
export class VariablePicker {
  protected readonly current = inject(Current);
  readonly variable = input.required<Variable>();
  protected readonly picked = computed(() => this.current.picked()[this.variable().name] ?? this.variable().value);
  protected readonly items = computed<readonly PickerItem[]>(() => [...(this.variable().all ? [{ id: ALL, label: 'All of them' }] : []), ...choicesOf(this.variable()).map((own) => ({ id: own, label: own }))]);
  protected readonly text = computed(() => (this.picked().includes(ALL) ? 'All' : this.picked().length > 2 ? `${this.picked().length} of ${choicesOf(this.variable()).length}` : this.picked().join(', ') || 'None'));

  protected pick(ids: readonly string[]): void {
    const { name } = this.variable();
    // All of them and some of them do not go together: what was pressed last counts.
    const all = ids.includes(ALL) && !this.picked().includes(ALL);
    const some = ids.filter((id) => id !== ALL);
    this.current.pick(name, all || (!some.length && this.variable().all) ? [ALL] : some.length ? some : this.picked());
  }
}
