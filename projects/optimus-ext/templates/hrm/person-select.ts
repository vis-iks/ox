import { Component, computed, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import type { Person } from './model';
import { Face } from './parts';
import { Staff } from './staff';
import { byName } from './words';

/** Somebody to choose, with their face. */
@Component({
  selector: 'ox-hrm-person-select',
  imports: [Face, FormsModule, Select],
  template: `
    <p-select fluid appendTo="body" optionLabel="name" optionValue="id" filterBy="name,role" [filter]="true" [inputId]="inputId()" [placeholder]="placeholder()" [showClear]="clearable()" [options]="all()" [ngModel]="person()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="person.set($event ?? null)">
      <ng-template #selectedItem let-own>@if (own) { <span class="one"><ox-hrm-face size="small" [id]="own.id" />{{ own.name }}</span> }</ng-template>
      <ng-template #item let-own><span class="one"><ox-hrm-face size="small" [id]="own.id" /><span>{{ own.name }}</span><span class="role">{{ own.role }}</span></span></ng-template>
    </p-select>
  `,
  styles: `:host { display: block; min-width: 0; } .one { display: flex; align-items: center; gap: 0.5rem; min-width: 0; white-space: nowrap; } ox-hrm-face { margin-block: -0.125rem; } .role { color: var(--p-text-muted-color); font-size: 0.875rem; }`,
})
export class PersonSelect {
  private readonly staff = inject(Staff);
  readonly inputId = input.required<string>();
  readonly person = model<string | null>(null);
  readonly people = input<readonly Person[] | null>(null);
  readonly except = input<string | null>(null);
  readonly placeholder = input('');
  readonly clearable = input(false);
  protected readonly all = computed(() => [...(this.people() ?? this.staff.here())].filter(({ id }) => id !== this.except()).sort(byName));
}
