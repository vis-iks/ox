import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type KanbanMove, OxKanban, OxKanbanCard, OxKanbanColumnHeader, cardsByColumn } from 'optimus-ext/kanban';
import { BOARD } from './board-look';
import { Book } from './book';
import { DealCard } from './deal-card';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Deal } from './model';
import { DAY, money, moneyShort, sum } from './words';

/** How long a deal that ended stays on the board. */
const KEEP = 30;

/** The deals per stage. The two at the end are folded, and take a deal all the same: drop it there to win or lose it. */
@Component({
  selector: 'ox-crm-board',
  imports: [Button, DealCard, OxKanban, OxKanbanCard, OxKanbanColumnHeader],
  template: `
    <ox-kanban ariaLabel="Deals per stage" [columns]="columns()" [cards]="cards()" [(collapsed)]="folded" (onSelect)="desk.open($any('deal/' + $event))" (onMove)="move($event)">
      <ng-template oxKanbanColumnHeader let-column>
        <h3 class="cut">{{ column.column.title }}</h3>
        <span class="muted small number" [attr.aria-label]="column.countLabel">{{ column.countText }}</span>
        @if (sums()[column.column.id]; as own) { <span class="muted small sum" [title]="own.title">{{ short(own.value) }}</span> }
        @if (!column.collapsed && !desk.stage(column.column.id).end) { <p-button class="add" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="'New deal in ' + column.column.title" (onClick)="desk.creating.set({ kind: 'deal', stage: column.column.id })" /> }
      </ng-template>
      <ng-template oxKanbanCard let-card><ox-crm-card [id]="card.id" /></ng-template>
    </ox-kanban>
  `,
  styles: [LOOK, BOARD],
})
export class DealBoard {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  readonly deals = input.required<readonly Deal[]>();
  protected readonly short = moneyShort;
  protected readonly folded = signal<readonly string[]>(this.desk.stages().filter(({ end }) => end).map(({ id }) => id));
  protected readonly columns = computed(() => this.desk.stages().map(({ id, name }) => ({ id, title: name })));
  private readonly shown = computed(() => this.deals().filter(({ closed }) => !closed || Date.now() - Date.parse(closed) < KEEP * DAY));
  protected readonly cards = computed(() => this.shown().map(({ id, stage, title }) => ({ id, columnId: stage, title })));
  protected readonly sums = computed(() => Object.fromEntries(this.desk.stages().map(({ id, chance, end }) => {
    const value = sum(this.shown().filter(({ stage }) => stage === id).map((deal) => deal.value));
    return [id, value ? { value, title: end ? `${money(value)} in the last ${KEEP} days` : `${money(value)}, of which about ${money((value * chance) / 100)} will be won` } : null];
  })));

  protected move({ cardId, fromColumn, toColumn, toIndex }: KanbanMove): void {
    const { end, name } = this.desk.stage(toColumn);
    if (end && fromColumn !== toColumn) return this.desk.closing.set({ deal: cardId, end });
    const others = (cardsByColumn(this.columns(), this.cards()).get(toColumn) ?? []).filter(({ id }) => id !== cardId);
    const before = others[toIndex]?.id;
    const undo = this.book.move(cardId, { stage: toColumn }, before ?? others.at(-1)?.id ?? null, !before);
    if (fromColumn !== toColumn) this.desk.undoable(`${this.book.deal(cardId)!.title} moved to ${name}`, undo);
  }
}
