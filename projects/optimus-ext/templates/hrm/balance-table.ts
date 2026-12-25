import { Component, computed, inject, input } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { PersonLink } from './parts';
import { Staff } from './staff';
import { count, today } from './words';

/** The holidays of everybody this viewer may know them of: what they get, what is gone and what is left. */
@Component({
  selector: 'ox-hrm-balance-table',
  imports: [PersonLink, TableModule],
  template: `
    <p-table dataKey="id" size="small" scrollHeight="flex" sortField="left" [sortOrder]="-1" [scrollable]="true" [value]="$any(rows())" [tableStyle]="{ 'min-width': '52rem' }">
      <ng-template #header><tr><th pSortableColumn="name">Name <p-sortIcon field="name" /></th>@for (column of columns; track column.id) { <th class="end" [pSortableColumn]="column.id">{{ column.name }} <p-sortIcon [field]="column.id" /></th> }<th>How much is taken</th></tr></ng-template>
      <ng-template #body let-row><tr><td><ox-hrm-person small [id]="row.id" /></td>@for (column of columns; track column.id) { <td class="end number" [class.strong]="column.id === 'left'" [class.bad]="column.id === 'left' && row.left < 0">{{ row[column.id] || (column.id === 'left' ? 0 : '–') }}</td> }<td><span class="track" role="img" [attr.aria-label]="row.words"><span class="taken" [style.width.%]="row.takenPart"></span><span class="planned" [style.width.%]="row.plannedPart"></span></span></td></tr></ng-template>
      <ng-template #emptymessage><tr><td colspan="8" class="muted">Nobody here whose days you may see.</td></tr></ng-template>
    </p-table>
  `,
  styles: [LOOK, `
    :host { display: block; min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: hidden; }
    .end { text-align: end; }
    .track { display: flex; min-width: 8rem; height: 0.5rem; border-radius: 1rem; background: var(--p-content-border-color); overflow: hidden; }
    .taken { background: var(--p-primary-color); }
    .planned { background: color-mix(in srgb, var(--p-primary-color) 45%, transparent); }
  `],
})
export class BalanceTable {
  private readonly leaves = inject(Leaves);
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly people = input.required<readonly Person[]>();
  protected readonly columns = [{ id: 'given', name: 'This year' }, { id: 'kept', name: 'From last year' }, { id: 'taken', name: 'Taken' }, { id: 'planned', name: 'Planned' }, { id: 'asked', name: 'Asked' }, { id: 'left', name: 'Left' }] as const;
  protected readonly rows = computed(() => this.people().filter(({ id }) => this.staff.may('work', id)).map((person) => {
    const { given, kept, taken, planned, asked, left } = this.leaves.balance(person, 'holiday');
    const all = Math.max(1, given + kept);
    return { id: person.id, name: person.name, given, kept, taken, planned, asked, left, takenPart: (taken / all) * 100, plannedPart: ((planned + asked) / all) * 100, words: `${count(taken, 'day')} taken and ${planned + asked} planned of ${given + kept} in ${today().slice(0, 4)}` };
  }));
}
