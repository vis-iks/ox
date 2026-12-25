import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Card } from './card';
import { GROUPS } from './data';
import { LOOK } from './look';
import type { Part, Person } from './model';
import { Office } from './office';
import { Faces } from './parts';
import { Staff } from './staff';
import { sum } from './words';

/** The teams somebody works for, with how much of their time, and the groups beside them. */
@Component({
  selector: 'ox-hrm-teams',
  imports: [Button, Card, Dialog, Faces, FormsModule, InputNumber, InputText, OxItemPicker, Select, Tag],
  template: `
    <ox-hrm-card title="Teams">
      @if (hr()) { <p-button acts size="small" severity="secondary" [text]="true" label="Change" ariaLabel="Change the teams" (onClick)="edit()" /> }
      <ul>
        @for (part of parts(); track part.team) {
          <li><div class="line"><span class="grow"><span class="strong">{{ part.name }}</span><span class="muted small block">{{ part.as }}</span></span><ox-hrm-faces [ids]="part.mates" [most]="4" /><span class="number share">{{ part.share }}%</span></div><span class="track" aria-hidden="true"><span [style.width.%]="part.share"></span></span></li>
        }
      </ul>
      <div class="line wrap groups">
        @for (group of groups(); track group.id) { <p-tag severity="secondary" [icon]="group.icon" [value]="group.name" /> } @empty { @if (!may()) { <span class="muted small">In no other group.</span> } }
        @if (may()) { <ox-item-picker label="Groups" icon="pi pi-plus" multiple [searchable]="false" [items]="all" [selected]="person().groups" (selectedChange)="staff.set([person().id], { groups: $event }, 'The groups are changed')" /> }
      </div>
    </ox-hrm-card>
    <p-dialog closeAriaLabel="Close" [header]="'Teams of ' + person().name" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(38rem, calc(100vw - 2rem))' }" [(visible)]="open">
      <div class="stack tight">
        @for (part of draft(); track $index; let at = $index) {
          <div class="line row">
            <p-select class="team" appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'Team ' + (at + 1)" [options]="$any(office.teams())" [ngModel]="part.team" (ngModelChange)="set(at, { team: $event })" />
            <input pInputText class="grow" [attr.aria-label]="'What they do in team ' + (at + 1)" [ngModel]="part.as" (ngModelChange)="set(at, { as: $event })" />
            <p-inputnumber inputStyleClass="share-field" suffix="%" [min]="0" [max]="100" [ariaLabel]="'Share for team ' + (at + 1)" [ngModel]="part.share" (ngModelChange)="set(at, { share: $event ?? 0 })" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Take team ' + (at + 1) + ' off'" title="Take off" [disabled]="draft().length === 1" (onClick)="drop(at)" />
          </div>
        }
        <div class="line"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Another team" [disabled]="draft().length >= office.teams().length" (onClick)="more()" /><span class="grow"></span><span class="number small" [class.bad]="total() !== 100">Together {{ total() }}%</span></div>
        <p class="muted small">The first is the team that counts for leave and for the organogram.</p>
      </div>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button label="Save" [disabled]="total() !== 100" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ul { display: grid; gap: 0.875rem; }
    .block { display: block; }
    .share { min-width: 2.75rem; text-align: end; }
    .track { display: block; height: 0.375rem; margin-top: 0.375rem; border-radius: 1rem; background: var(--p-content-border-color); overflow: hidden; }
    .track span { display: block; height: 100%; border-radius: inherit; background: var(--p-primary-color); }
    .groups { margin-top: 1rem; }
    .team { width: 11rem; }
    .row ::ng-deep .share-field { width: 5rem; }
    @media (max-width: 40rem) { .row { flex-wrap: wrap; } .row .grow { flex-basis: 60%; } }
  `],
})
export class TeamsCard {
  protected readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly all = GROUPS.map(({ id, name, icon }) => ({ id, label: name, icon }));
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly may = computed(() => this.staff.may('work', this.person().id));
  protected readonly groups = computed(() => GROUPS.filter(({ id }) => this.person().groups.includes(id)));
  protected readonly parts = computed(() => this.person().parts.map((part) => ({ ...part, name: this.office.team(part.team).name, mates: this.staff.inTeam(part.team).filter(({ id }) => id !== this.person().id).map(({ id }) => id) })));
  protected readonly open = signal(false);
  protected readonly draft = signal<readonly Part[]>([]);
  protected readonly total = computed(() => sum(this.draft().map(({ share }) => share)));

  protected edit(): void {
    this.draft.set(this.person().parts);
    this.open.set(true);
  }
  protected set(at: number, patch: Partial<Part>): void {
    this.draft.update((all) => all.map((own, index) => (index === at ? { ...own, ...patch } : own)));
  }
  /** Another team takes its part from the first one. */
  protected more(): void {
    const team = this.office.teams().find(({ id }) => !this.draft().some((own) => own.team === id))!;
    this.draft.update(([first, ...rest]) => [{ ...first, share: Math.max(0, first.share - 10) }, ...rest, { team: team.id, share: 10, as: '' }]);
  }
  protected drop(at: number): void {
    const { share } = this.draft()[at];
    this.draft.update((all) => all.filter((_, index) => index !== at).map((own, index) => (index ? own : { ...own, share: own.share + share })));
  }
  protected save(): void {
    const { id, name } = this.person();
    this.open.set(false);
    this.staff.set([id], { parts: this.draft(), team: this.draft()[0].team }, `The teams of ${name} are changed`);
  }
}
