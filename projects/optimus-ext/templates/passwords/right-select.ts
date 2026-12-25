import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { LOOK } from './look';
import type { Right } from './model';
import { RIGHTS, RIGHT_IDS } from './names';

/** What somebody may do with a vault, each with what it means. */
@Component({
  selector: 'ox-passwords-right',
  imports: [FormsModule, Select],
  template: `
    <p-select fluid size="small" appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="label()" [options]="options()" [ngModel]="value() ?? 'none'" [ngModelOptions]="{ standalone: true }" (ngModelChange)="change.emit($event === 'none' ? null : $event)">
      <ng-template #item let-own><span class="two-lines"><span>{{ own.name }}</span><span class="muted small">{{ own.detail }}</span></span></ng-template>
    </p-select>
  `,
  styles: [LOOK, `:host { display: block; flex: none; width: 9rem; }`],
})
export class RightSelect {
  readonly value = input<Right | null>(null);
  readonly label = input.required<string>();
  /** They have something already, through a group: then nothing chosen here does not mean no access. */
  readonly grouped = input(false);
  readonly change = output<Right | null>();
  protected readonly options = computed(() => [this.grouped() ? { id: 'none', name: 'By group', detail: 'What the group may do, and no more' } : { id: 'none', name: 'No access', detail: 'Does not see that it is there' }, ...RIGHT_IDS.map((id) => ({ id, ...RIGHTS[id] }))]);
}
