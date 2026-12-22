import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { type KanbanCard, type KanbanColumn, type KanbanMove, OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxKanbanEmpty, applyKanbanMove } from 'optimus-ext/kanban';

const COLUMNS: readonly KanbanColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing', wipLimit: 2 },
  { id: 'done', title: 'Done' },
];

const CARDS: readonly KanbanCard[] = [
  { id: 'T-1', key: 'T-1', title: 'Checkout times out when payments are slow', columnId: 'doing', tags: ['checkout'], assignee: 'Robin Vermeulen' },
  { id: 'T-2', key: 'T-2', title: 'Retry budget for the payments client', columnId: 'doing', tags: ['checkout'], assignee: 'Sam de Wit' },
  { id: 'T-3', key: 'T-3', title: 'Search ignores stock level', columnId: 'todo', tags: ['search'] },
  { id: 'T-4', key: 'T-4', title: 'Empty state for saved views', columnId: 'todo' },
  { id: 'T-5', key: 'T-5', title: 'Rotate the signing keys', columnId: 'done', assignee: 'Noor Bakker' },
];

/**
 * Basic
 * Columns of cards; drag a card, or press Ctrl+Arrow on a focused one. The board only reports the move: the page applies it with `applyKanbanMove`.
 */
@Component({
  selector: 'ox-demo-kanban-basic',
  imports: [OxKanban],
  template: `
    <div style="height: 22rem">
      <ox-kanban [columns]="columns" [cards]="cards()" [selectedId]="selected()" (onMove)="move($event)" (onSelect)="selected.set($event)" />
    </div>
  `,
})
export class KanbanBasicDemo {
  readonly columns = COLUMNS;
  readonly cards = signal(CARDS);
  readonly selected = signal<string | null>(null);

  move(move: KanbanMove): void {
    this.cards.update((list) => applyKanbanMove(list, move));
  }
}

/**
 * Limits and collapsed columns
 * `Doing` is at its limit. With `enforceWip` a full column takes no new card; a column collapses to a thin strip and `collapsed` follows.
 */
@Component({
  selector: 'ox-demo-kanban-limits',
  imports: [OxKanban],
  template: `
    <div style="height: 22rem">
      <ox-kanban [columns]="columns" [cards]="cards()" enforceWip [(collapsed)]="collapsed" (onMove)="move($event)" />
    </div>
  `,
})
export class KanbanLimitsDemo {
  readonly columns = COLUMNS;
  readonly cards = signal(CARDS);
  readonly collapsed = signal<readonly string[]>(['done']);

  move(move: KanbanMove): void {
    this.cards.update((list) => applyKanbanMove(list, move));
  }
}

/**
 * Template
 * `oxKanbanCard` draws a card, `oxKanbanColumnHeader` the header beside the collapse button and `oxKanbanEmpty` an empty column. The card keeps its role, focus, keys and drag.
 */
@Component({
  selector: 'ox-demo-kanban-template',
  imports: [OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxKanbanEmpty, Tag],
  template: `
    <div style="height: 22rem">
      <ox-kanban [columns]="columns" [cards]="cards()" (onMove)="move($event)">
        <ng-template oxKanbanCard let-card let-index="index">
          <strong>{{ index + 1 }}. {{ card.title }}</strong>
          @for (tag of card.tags ?? []; track tag) {
            <p-tag [value]="tag" severity="info" />
          }
        </ng-template>
        <ng-template oxKanbanColumnHeader let-column>
          <strong>{{ column.column.title }}</strong>
          <span>{{ column.countText }}</span>
          @if (column.wipText) {
            <p-tag [value]="column.wipText" severity="warn" />
          }
        </ng-template>
        <ng-template oxKanbanEmpty let-text="text"><em>{{ text }}</em></ng-template>
      </ox-kanban>
    </div>
  `,
})
export class KanbanTemplateDemo {
  readonly columns = COLUMNS;
  readonly cards = signal(CARDS.filter((card) => card.columnId !== 'done'));

  move(move: KanbanMove): void {
    this.cards.update((list) => applyKanbanMove(list, move));
  }
}
