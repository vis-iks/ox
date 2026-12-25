import { Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { LOOK } from './look';
import type { OwnField } from './model';
import { Act } from './parts';

const TYPES = [{ id: 'text', name: 'Text' }, { id: 'secret', name: 'Hidden' }, { id: 'check', name: 'Yes or no' }];

/** Fields you make up yourself: a customer number, a security question, a switch. */
@Component({
  selector: 'ox-passwords-edit-own',
  imports: [Act, Button, FormsModule, InputText, Select, ToggleSwitch],
  template: `
    <span class="label">Your own fields</span>
    @for (own of fields(); track $index) {
      <div class="own">
        <input pInputText fluid autocomplete="off" placeholder="Name" [attr.aria-label]="'Name of field ' + ($index + 1)" [ngModel]="own.name" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($index, { name: $event })" />
        @if (own.type === 'check') { <span class="switch"><p-toggleswitch [ariaLabel]="own.name || 'Yes or no'" [ngModel]="own.value === 'yes'" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($index, { value: $event ? 'yes' : 'no' })" /></span> }
        @else { <input pInputText fluid autocomplete="off" placeholder="What it is" [type]="own.type === 'secret' ? 'password' : 'text'" [attr.aria-label]="'Value of field ' + ($index + 1)" [ngModel]="own.value" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($index, { value: $event })" /> }
        <p-select fluid appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'Kind of field ' + ($index + 1)" [options]="types" [ngModel]="own.type" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($index, { type: $event, value: $event === 'check' ? 'yes' : own.value })" />
        <ox-passwords-act icon="pi pi-times" [label]="'Take field ' + ($index + 1) + ' away'" (press)="remove($index)" />
      </div>
    }
    <p-button class="add" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a field" (onClick)="add()" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .own { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) 8rem auto; align-items: center; gap: 0.5rem; }
    .switch { display: flex; }
    .add { justify-self: start; margin-inline-start: -0.5rem; }
    @media (max-width: 40rem) { .own { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; } .own ox-passwords-act { grid-column: 3; grid-row: 1; } .own p-select { grid-column: 1 / -1; } }
  `],
})
export class EditOwn {
  readonly fields = model.required<readonly OwnField[]>();
  protected readonly types = TYPES;

  protected set(at: number, patch: Partial<OwnField>): void {
    this.fields.update((all) => all.map((own, index) => (index === at ? { ...own, ...patch } : own)));
  }
  protected add(): void {
    this.fields.update((all) => [...all, { name: '', value: '', type: 'text' }]);
  }
  protected remove(at: number): void {
    this.fields.update((all) => all.filter((_, index) => index !== at));
  }
}
