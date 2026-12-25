import { Component, computed, inject, input } from '@angular/core';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { OrgBranch } from './org-branch';
import { Staff } from './staff';

/** The organogram. The office can drag somebody onto another lead. */
@Component({
  selector: 'ox-hrm-tree',
  imports: [OrgBranch],
  template: `
    @if (movable()) { <p class="muted small">Drag somebody onto another person to give them that lead.</p> }
    <div class="scroll" tabindex="0" role="region" aria-label="Organogram">@for (own of tops(); track own.id) { <ox-hrm-branch [person]="own" [shown]="shown()" [movable]="movable()" (moved)="move($event.person, $event.lead)" /> }</div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 0.75rem; flex: 1; min-height: 0; }
    .scroll { min-width: 0; overflow: auto; padding: 0.25rem 0 1rem; }
    .scroll:focus-visible { outline: 1px solid var(--p-primary-color); }
    ox-hrm-branch + ox-hrm-branch { margin-top: 2rem; }
  `],
})
export class PeopleTree {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly people = input.required<readonly Person[]>();
  protected readonly movable = computed(() => this.office.access() === 'hr');
  protected readonly tops = computed(() => this.staff.here().filter(({ lead }) => !lead));
  protected readonly shown = computed(() => (this.people().length < this.staff.here().length ? new Set(this.people().map(({ id }) => id)) : null));

  protected move(person: string, lead: string): void {
    if (this.staff.person(person).lead === lead) return;
    if (this.staff.leads(person, lead)) return this.office.say('That would go round in a circle');
    this.staff.set([person], { lead }, `${this.staff.person(lead).name} leads ${this.staff.person(person).name}`);
  }
}
