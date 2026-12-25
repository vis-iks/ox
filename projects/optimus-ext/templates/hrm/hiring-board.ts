import { Component, computed, inject, input, signal } from '@angular/core';
import { type KanbanMove, OxKanban, OxKanbanCard, OxKanbanColumnHeader, cardsByColumn } from 'optimus-ext/kanban';
import { BOARD } from './board-look';
import { CandidateCard } from './candidate-card';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Candidate, StepId } from './model';
import { STEPS } from './names';
import { Office } from './office';

/** The candidates per step. The last two are folded, and take somebody all the same: drop them there to hire them or to say no. */
@Component({
  selector: 'ox-hrm-hiring-board',
  imports: [CandidateCard, OxKanban, OxKanbanCard, OxKanbanColumnHeader],
  template: `
    <ox-kanban ariaLabel="Candidates per step" [columns]="columns" [cards]="cards()" [(collapsed)]="folded" (onSelect)="office.candidate($event)" (onMove)="move($event)">
      <ng-template oxKanbanColumnHeader let-column><h3 class="cut">{{ column.column.title }}</h3><span class="muted small number" [attr.aria-label]="column.countLabel">{{ column.countText }}</span></ng-template>
      <ng-template oxKanbanCard let-card><ox-hrm-candidate-card [id]="card.id" /></ng-template>
    </ox-kanban>
  `,
  styles: [LOOK, BOARD],
})
export class HiringBoard {
  private readonly hiring = inject(Hiring);
  protected readonly office = inject(Office);
  readonly candidates = input.required<readonly Candidate[]>();
  protected readonly folded = signal<readonly string[]>(STEPS.filter(({ end }) => end).map(({ id }) => id));
  protected readonly columns = STEPS.map(({ id, name }) => ({ id, title: name }));
  protected readonly cards = computed(() => this.candidates().map(({ id, step, name }) => ({ id, columnId: step, title: name })));

  protected move({ cardId, toColumn, toIndex }: KanbanMove): void {
    const others = (cardsByColumn(this.columns, this.cards()).get(toColumn) ?? []).filter(({ id }) => id !== cardId);
    this.hiring.move(cardId, toColumn as StepId, others[toIndex]?.id ?? null);
  }
}
