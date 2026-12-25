import { Component, computed, inject, input, signal } from '@angular/core';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';
import { type KanbanMove, OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxKanbanEmpty } from 'optimus-ext/kanban';
import { BOARD } from './board-look';
import { Book } from './book';
import { DealCard } from './deal-card';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Deal } from './model';
import { addDays, money, monthName, monthOf, moneyShort, sum, today } from './words';

const LATE = 'late';
const LATER = 'later';

/** The same day in another month, or the last one when that month is shorter. */
export function inMonth(day: string, month: string): string {
  const last = addDays(`${monthOf(`${month}-01`, 1)}-01`, -1);
  const own = `${month}-${day.slice(8, 10)}`;
  return own > last ? last : own;
}

/** What is expected per month. Drag a deal to the month in which it will be signed. */
@Component({
  selector: 'ox-crm-forecast',
  imports: [DealCard, OxBulletMeter, OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxKanbanEmpty],
  template: `
    <div class="now">
      <p class="muted small number"><span class="strong">{{ euros(won()) }}</span> won this month, and about <span class="strong">{{ euros(likely()) }}</span> more to come. The target is {{ euros(target()) }}.</p>
      <ox-bullet-meter label="Won this month and expected" severity="success" [value]="won() + likely()" [target]="target()" [max]="max()" [formatter]="euros" />
    </div>
    <ox-kanban ariaLabel="Deals per month" [columns]="columns()" [cards]="cards()" [(collapsed)]="folded" (onSelect)="desk.open($any('deal/' + $event))" (onMove)="move($event)">
      <ng-template oxKanbanColumnHeader let-column>
        <span class="grow">
          <h3 class="cut" [class.bad]="column.column.id === 'late'">{{ column.column.title }}</h3>
          @if (!column.collapsed) { <span class="muted small sum cut">{{ short(sums()[column.column.id].all) }}, {{ short(sums()[column.column.id].likely) }} likely</span> }
        </span>
        <span class="muted small number" [attr.aria-label]="column.countLabel">{{ column.countText }}</span>
      </ng-template>
      <ng-template oxKanbanCard let-card><ox-crm-card [id]="card.id" /></ng-template>
      <ng-template oxKanbanEmpty><span class="muted small">Nothing expected</span></ng-template>
    </ox-kanban>
  `,
  styles: [LOOK, BOARD, `
    :host { display: flex; flex-direction: column; gap: 1rem; }
    .now { display: grid; gap: 0.5rem; margin-inline: 0.5rem; }
    .now .strong { color: var(--p-text-color); }
    .sum { display: block; }
    ox-kanban { flex: 1; min-height: 0; }
  `],
})
export class DealForecast {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  readonly deals = input.required<readonly Deal[]>();
  /** Whose target counts; everybody's when it is empty. */
  readonly owners = input<readonly string[]>([]);
  protected readonly euros = money;
  protected readonly short = moneyShort;
  protected readonly folded = signal<readonly string[]>([]);
  private readonly month = monthOf(today());

  private readonly open = computed(() => this.deals().filter(({ stage }) => !this.desk.stage(stage).end));
  private readonly months = [0, 1, 2].map((further) => monthOf(this.month, further));
  protected readonly columns = computed(() => [
    ...(this.open().some((deal) => this.columnOf(deal) === LATE) ? [{ id: LATE, title: 'Should be signed already' }] : []),
    ...this.months.map((id) => ({ id, title: monthName(id) })),
    { id: LATER, title: 'Later, or no date' },
  ]);
  protected readonly cards = computed(() => this.open().map((deal) => ({ id: deal.id, columnId: this.columnOf(deal), title: deal.title })));
  protected readonly sums = computed(() => Object.fromEntries(this.columns().map(({ id }) => {
    const own = this.open().filter((deal) => this.columnOf(deal) === id);
    return [id, { all: sum(own.map(({ value }) => value)), likely: this.book.weighted(own) }];
  })));
  protected readonly won = computed(() => sum(this.deals().filter(({ closed, stage }) => closed && this.desk.stage(stage).end === 'won' && monthOf(closed) === this.month).map(({ value }) => value)));
  protected readonly likely = computed(() => this.sums()[this.month].likely);
  protected readonly target = computed(() => sum(this.desk.team.filter(({ id }) => !this.owners().length || this.owners().includes(id)).map(({ target }) => target)));
  protected readonly max = computed(() => Math.max(this.target(), this.won() + this.likely()) * 1.1);

  private columnOf({ closes }: Deal): string {
    if (!closes) return LATER;
    if (closes < today()) return LATE;
    return this.months.includes(closes.slice(0, 7)) ? closes.slice(0, 7) : LATER;
  }
  protected move({ cardId, fromColumn, toColumn }: KanbanMove): void {
    if (fromColumn === toColumn || toColumn === LATE) return;
    const deal = this.book.deal(cardId)!;
    // Never in the past: this month means today or later.
    const day = toColumn === LATER ? inMonth(today(), monthOf(this.month, 3)) : [inMonth(deal.closes ?? today(), toColumn), today()].sort()[1];
    this.book.set([`deal/${cardId}`], { closes: day }, `${deal.title} is expected in ${toColumn === LATER ? monthName(day) : monthName(toColumn)}`);
  }
}
