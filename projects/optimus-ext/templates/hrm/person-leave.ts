import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { BalanceList } from './balance-list';
import { Card } from './card';
import { LeaveList } from './leave-list';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { today } from './words';

/** The leave of one person: what is left, what is planned and what was. */
@Component({
  selector: 'ox-hrm-person-leave',
  imports: [BalanceList, Button, Card, LeaveList],
  template: `
    <div class="stack">
      <ox-hrm-card flush title="Coming"><p-button acts size="small" icon="pi pi-plus" [label]="self() ? 'Ask for leave' : 'Put in leave'" (onClick)="office.asking.set({ person: person().id })" /><ox-hrm-leaves empty="Nothing planned." [items]="coming()" /></ox-hrm-card>
      <ox-hrm-card flush title="Before"><ox-hrm-leaves empty="Nothing until now." [items]="before()" /></ox-hrm-card>
    </div>
    <ox-hrm-card flush [title]="'Left in ' + year"><ox-hrm-balances whole [person]="person().id" /></ox-hrm-card>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr) 22rem; align-items: start; gap: 1.25rem; } .stack { gap: 1.25rem; } @container (max-width: 56rem) { :host { grid-template-columns: minmax(0, 1fr); } }`],
})
export class PersonLeave {
  private readonly leaves = inject(Leaves);
  protected readonly office = inject(Office);
  readonly person = input.required<Person>();
  protected readonly year = today().slice(0, 4);
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  private readonly all = computed(() => this.leaves.of(this.person().id));
  /** The next one first. */
  protected readonly coming = computed(() => this.all().filter(({ to }) => to >= today()).reverse());
  protected readonly before = computed(() => this.all().filter(({ to }) => to < today()));
}
