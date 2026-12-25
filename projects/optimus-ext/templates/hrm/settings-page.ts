import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { OX_SETTINGS_LAYOUT_IMPORTS } from 'optimus-ext/settings-layout';
import { Files } from './files';
import { LOOK } from './look';
import { SettingsCompany } from './settings-company';
import { SettingsLeave } from './settings-leave';
import { SettingsRights } from './settings-rights';
import { SettingsSteps } from './settings-steps';
import { Staff } from './staff';
import { money, sum } from './words';

const GROUPS = [
  { label: 'Company', items: [{ id: 'company', label: 'Teams and places', icon: 'pi pi-building' }, { id: 'rights', label: 'Who sees what', icon: 'pi pi-lock' }] },
  { label: 'Agreements', items: [{ id: 'leave', label: 'Leave and free days', icon: 'pi pi-calendar' }, { id: 'learning', label: 'Learning', icon: 'pi pi-book' }] },
  { label: 'Coming and going', items: [{ id: 'first', label: 'First days', icon: 'pi pi-sign-in' }, { id: 'last', label: 'Last days', icon: 'pi pi-sign-out' }] },
];
const TEXTS: Readonly<Record<string, string>> = {
  company: '',
  rights: 'Everybody looks through their own eyes. Try it: look as somebody else at the top right.',
  leave: '',
  learning: 'What everybody can spend on courses. A lead agrees with each one.',
  first: 'When you add somebody, each of these goes to whoever has to do it.',
  last: 'When somebody leaves, each of these goes to whoever has to do it.',
};

/** What the company agreed on. A change counts right away, on every page. */
@Component({
  selector: 'ox-hrm-settings',
  imports: [FormsModule, InputNumber, OX_SETTINGS_LAYOUT_IMPORTS, SettingsCompany, SettingsLeave, SettingsRights, SettingsSteps],
  template: `
    <ox-settings-layout label="Settings" [groups]="groups" [(active)]="open">
      <h2 oxSettingsHeader>{{ title() }}</h2>
      @if (text(); as text) { <p class="muted intro">{{ text }}</p> }
      @switch (open()) {
        @case ('rights') { <ox-hrm-settings-rights /> }
        @case ('leave') { <ox-hrm-settings-leave /> }
        @case ('learning') {
          <ox-setting-row heading="For each person, a year" [description]="spent()"><p-inputnumber size="small" mode="currency" currency="EUR" locale="en" ariaLabel="For each person, a year" [maxFractionDigits]="0" [min]="0" [step]="100" [showButtons]="true" [ngModel]="files.learning()" (ngModelChange)="files.learning.set($event ?? 0)" /></ox-setting-row>
        }
        @case ('first') { <ox-hrm-settings-steps list="first" /> }
        @case ('last') { <ox-hrm-settings-steps list="last" /> }
        @default { <ox-hrm-settings-company /> }
      }
    </ox-settings-layout>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); min-height: 100%; } .intro { margin-bottom: 1rem; }`],
})
export class SettingsPage {
  protected readonly files = inject(Files);
  private readonly staff = inject(Staff);
  protected readonly groups = GROUPS;
  protected readonly open = signal<string | null>('company');
  protected readonly title = computed(() => GROUPS.flatMap(({ items }) => items).find(({ id }) => id === this.open())?.label ?? '');
  protected readonly text = computed(() => TEXTS[this.open() ?? ''] ?? '');
  protected readonly spent = computed(() => `${money(sum(this.staff.here().map(({ id }) => this.files.spent(id))))} is spent or agreed on this year.`);
}
