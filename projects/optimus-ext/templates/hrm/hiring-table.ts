import { Component, computed, inject, input } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Candidate } from './model';
import { STEPS } from './names';
import { Face, PlaceLink } from './parts';
import { dayWord, today } from './words';

/** The same candidates as rows, to sort. */
@Component({
  selector: 'ox-hrm-hiring-table',
  imports: [Face, OxTimeAgo, PlaceLink, TableModule],
  template: `
    <p-table dataKey="id" size="small" scrollHeight="flex" sortField="made" [sortOrder]="-1" [scrollable]="true" [value]="$any(rows())" [tableStyle]="{ 'min-width': '52rem' }">
      <ng-template #header><tr><th pSortableColumn="name">Name <p-sortIcon field="name" /></th><th pSortableColumn="at">Step <p-sortIcon field="at" /></th><th>Before this</th><th pSortableColumn="source">Found us by <p-sortIcon field="source" /></th><th pSortableColumn="made">Wrote <p-sortIcon field="made" /></th><th>Next talk</th><th class="end" pSortableColumn="mark">Marks <p-sortIcon field="mark" /></th></tr></ng-template>
      <ng-template #body let-row><tr><td><a class="link line strong" [oxPlace]="{ page: 'hiring', candidate: row.id }"><ox-hrm-face size="small" [name]="row.name" />{{ row.name }}</a></td><td>{{ row.step }}@if (row.why) { <span class="muted small why">{{ row.why }}</span> }</td><td>{{ row.before }}</td><td>{{ row.source }}</td><td><ox-time-ago [at]="row.made" /></td><td>{{ row.talk ? word(row.talk) : '–' }}</td><td class="end number">{{ row.mark ?? '–' }}</td></tr></ng-template>
      <ng-template #emptymessage><tr><td colspan="7" class="muted">Nobody found.</td></tr></ng-template>
    </p-table>
  `,
  styles: [LOOK, `:host { display: block; min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: hidden; } .end { text-align: end; } .why { display: block; }`],
})
export class HiringTable {
  private readonly hiring = inject(Hiring);
  readonly candidates = input.required<readonly Candidate[]>();
  protected readonly word = dayWord;
  protected readonly rows = computed(() => this.candidates().map(({ id, name, step, why, past, source, made }) => {
    const at = STEPS.findIndex((own) => own.id === step);
    return { id, name, at, step: STEPS[at].name, why, before: past[0] ? `${past[0].role}, ${past[0].at}` : '–', source, made, talk: this.hiring.meetingsOf(id).find((own) => own.at.slice(0, 10) >= today())?.at, mark: this.hiring.maySee(id) ? this.hiring.mark(this.hiring.scoresOf(id)) : null };
  }));
}
