import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Card } from './card';
import { LOOK } from './look';
import type { Allergy, Person } from './model';
import { Office } from './office';
import { Staff } from './staff';
import { firstName } from './words';

/**
 * Allergies, and what to do when it goes wrong. This is about somebody's health, so they decide themselves whether
 * colleagues see it. Who does not share it looks the same as who has nothing to share, for the office too.
 */
@Component({
  selector: 'ox-hrm-health',
  imports: [Button, Card, Checkbox, FormsModule, InputText, Tag, ToggleSwitch],
  template: `
    @let own = person();
    <ox-hrm-card title="Allergies and food">
      @if (self() || own.shares) {
        <ul>
          @for (allergy of own.allergies; track allergy.name) {
            <li><div class="grow"><p class="line"><span class="strong">{{ allergy.name }}</span>@if (allergy.severe) { <p-tag severity="danger" value="Can be serious" /> }</p>@if (allergy.text) { <p class="small muted">{{ allergy.text }}</p> }</div>@if (self()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + allergy.name" title="Delete" (onClick)="remove(allergy)" /> }</li>
          } @empty { <li class="muted small">Nothing to know.</li> }
        </ul>
        @if (self()) {
          @if (adding()) {
            <form class="stack tight" (ngSubmit)="add()">
              <input pInputText pSize="small" name="name" autocomplete="off" aria-label="Allergy or food" placeholder="Allergy or food" [ngModel]="name()" (ngModelChange)="name.set($event)" />
              <input pInputText pSize="small" name="text" autocomplete="off" aria-label="What others have to know" placeholder="What others have to know or do" [ngModel]="text()" (ngModelChange)="text.set($event)" />
              <span class="line"><p-checkbox inputId="hrm-severe" name="severe" [binary]="true" [ngModel]="severe()" (ngModelChange)="severe.set($event)" /><label class="small grow" for="hrm-severe">Can be serious</label><p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="adding.set(false)" /><p-button size="small" type="submit" label="Add" [disabled]="!name().trim()" /></span>
            </form>
          } @else { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add" (onClick)="adding.set(true)" /> }
          <div class="line share"><label class="small grow" for="hrm-shares">Colleagues can see this, for lunch and in an emergency</label><p-toggleswitch inputId="hrm-shares" [ngModel]="own.shares" (ngModelChange)="staff.own(own.id, { shares: $event }, $event ? 'Colleagues can see it now' : 'Only you can see it now')" /></div>
        }
      } @else { <p class="muted small">{{ first() }} has not shared anything here.</p> }
    </ox-hrm-card>
  `,
  styles: [LOOK, `:host { display: block; } ul { display: grid; gap: 0.75rem; } li { display: flex; align-items: flex-start; gap: 0.5rem; } form, ul + p-button { margin-top: 0.75rem; } .share { margin-top: 0.75rem; padding-top: 0.875rem; border-top: 1px solid var(--p-content-border-color); }`],
})
export class HealthCard {
  private readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly adding = signal(false);
  protected readonly name = signal('');
  protected readonly text = signal('');
  protected readonly severe = signal(false);

  protected add(): void {
    const { id, allergies } = this.person();
    const name = this.name().trim();
    if (!name) return;
    this.staff.own(id, { allergies: [...allergies.filter((own) => own.name !== name), { name, text: this.text().trim(), severe: this.severe() }] }, `${name} added`);
    this.name.set('');
    this.text.set('');
    this.severe.set(false);
    this.adding.set(false);
  }
  protected remove({ name }: Allergy): void {
    const { id, allergies } = this.person();
    this.staff.own(id, { allergies: allergies.filter((own) => own.name !== name) }, `${name} deleted`);
  }
}
