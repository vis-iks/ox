import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { type KanbanCard, type KanbanMove, OxKanban, OxKanbanCard, OxKanbanColumnHeader, cardsByColumn } from 'optimus-ext/kanban';
import { OxProgressRing } from 'optimus-ext/progress-ring';
import { Card } from './card';
import { CompleteDialog } from './complete-dialog';
import { FilterBar } from './filter-bar';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue } from './model';
import { pointsOf } from './names';
import { Face } from './parts';
import { Project } from './project';
import { Sprints } from './sprints';
import { count, daysBetween, shortDay, today } from './words';

type Lanes = 'none' | 'person' | 'epic';
interface Lane {
  readonly id: string;
  readonly name: string;
  readonly person?: string | null;
  readonly color?: string;
  /** What a new issue in this lane starts with. */
  readonly start: Partial<Issue>;
  readonly cards: readonly KanbanCard[];
}

/** The sprint that runs now: what is in each column, whole or in a lane per person or epic. */
@Component({
  selector: 'ox-tracker-board',
  imports: [Button, Card, CompleteDialog, Face, FilterBar, FormsModule, OxEmptyState, OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxProgressRing, Select, Tag],
  template: `
    @if (sprint(); as sprint) {
      <header class="line wrap">
        <div class="grow">
          <h2>{{ sprint.name }}</h2>
          @if (sprint.goal) { <p class="muted">{{ sprint.goal }}</p> }
        </div>
        <span class="line small muted number"><ox-progress-ring size="small" label="Points finished" [value]="done()" [max]="all() || 1" />{{ done() }} of {{ all() }} points</span>
        <span class="line small number" [class.bad]="left() < 0" [class.muted]="left() >= 0" [title]="day(sprint.from!) + ' to ' + day(sprint.to!)"><i class="pi pi-clock" aria-hidden="true"></i>{{ leftText() }}</span>
        <p-button size="small" severity="secondary" [outlined]="true" label="Complete sprint" (onClick)="completing.set(true)" />
      </header>
      <ox-tracker-filter-bar>
        <p-select size="small" ariaLabel="Lanes" optionLabel="label" optionValue="value" [options]="ways" [ngModel]="by()" (ngModelChange)="by.set($event)" />
      </ox-tracker-filter-bar>
      @if (!cards().length) {
        <ox-empty-state icon="pi pi-filter-slash" title="Nothing fits" [text]="'None of the ' + words(inSprint().length, 'issue') + ' in this sprint fits what you look for.'" actionLabel="Show everything" (onAction)="filters.clear()" />
      } @else {
        <div class="board" [class.lanes]="by() !== 'none'">
          @for (lane of lanes(); track lane.id) {
            @if (by() !== 'none') {
              <h3 class="line lane">
                <button type="button" class="line fold" [attr.aria-expanded]="!folded().includes(lane.id)" (click)="fold(lane.id)">
                  <i class="pi" [class]="folded().includes(lane.id) ? 'pi-chevron-right' : 'pi-chevron-down'" aria-hidden="true"></i>
                  @if (lane.person !== undefined) { <ox-tracker-face size="small" [id]="lane.person" /> } @else if (lane.color) { <span class="dot" [style.background]="lane.color"></span> }
                  <span class="cut">{{ lane.name }}</span><span class="muted small count">{{ words(lane.cards.length, 'issue') }}</span>
                </button>
              </h3>
            }
            @if (!folded().includes(lane.id)) {
              <ox-kanban [ariaLabel]="by() === 'none' ? 'Board' : lane.name" [columns]="columns()" [cards]="lane.cards" [selectedId]="project.place().issue ?? null" [(collapsed)]="collapsed" (onSelect)="project.open($event)" (onMove)="move(lane, $event)">
                <ng-template oxKanbanColumnHeader let-column>
                  <h4 class="cut">{{ column.column.title }}</h4>
                  <span class="muted small number" [attr.aria-label]="column.countLabel">{{ column.countText }}</span>
                  @if (column.wipText) { <p-tag [severity]="column.wip === 'over' ? 'danger' : 'warn'" [value]="column.wipText" /> }
                  @if (!column.collapsed) { <p-button class="add" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="'New issue in ' + column.column.title" (onClick)="project.creating.set({ sprint: sprint.id, status: column.column.id, epic: lane.start.epic, assignee: lane.start.assignee })" /> }
                </ng-template>
                <ng-template oxKanbanCard let-card><ox-tracker-card [key]="card.id" /></ng-template>
              </ox-kanban>
            }
          }
        </div>
      }
      <ox-tracker-complete [sprint]="sprint" [(visible)]="completing" />
    } @else {
      <ox-empty-state class="nothing" icon="pi pi-objects-column" title="No sprint runs now" text="Choose in the backlog what to do in the next two weeks, and start it there." actionLabel="Go to the backlog" (onAction)="project.show('backlog')" />
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; min-height: 0; }
      header { gap: 0.5rem 1.25rem; }
      .nothing { margin: auto; }
      .board { flex: 1; min-height: 0; margin-inline: -0.5rem; --p-oxkanban-board-padding: 0 0.5rem 0.5rem; --p-oxkanban-board-gap: 0.75rem; --p-oxkanban-column-width: 16rem; --p-oxkanban-header-padding: 0.5rem; --p-oxkanban-list-gap: 0.5rem; --p-oxkanban-list-padding: 0.25rem 0.5rem 0.5rem; --p-oxkanban-card-padding-x: 0.75rem; --p-oxkanban-card-padding-y: 0.75rem; }
      .board ::ng-deep .ox-kanban-column:not(.ox-kanban-column-collapsed) { flex-grow: 1; }
      .board ::ng-deep .ox-kanban-column { background: color-mix(in srgb, var(--p-content-hover-background) 45%, var(--p-content-background)); }
      .lanes { overflow: auto; }
      .lanes ox-kanban { height: auto; }
      .lanes ox-kanban { --p-oxkanban-board-padding: 0 0.5rem 1rem; }
      h4 { font-size: 0.875rem; font-weight: 600; }
      ::ng-deep .ox-kanban-column-collapsed h4 { writing-mode: vertical-rl; }
      .add { margin-inline-start: auto; }
      .lane { position: sticky; inset-inline-start: 0; padding: 0.25rem 0.5rem; }
      .fold { padding: 0.25rem 0.375rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; cursor: pointer; }
      .fold:hover { background: var(--p-content-hover-background); }
      .fold .pi { font-size: 0.75rem; }
      .count { font-weight: 400; }
      .dot { width: 0.75rem; height: 0.75rem; border-radius: 50%; }
      @media (max-width: 40rem) { header > .grow { flex-basis: 100%; } .board { --p-oxkanban-column-width: min(17rem, 80vw); } }
    `,
  ],
})
export class BoardPage {
  protected readonly project = inject(Project);
  protected readonly filters = inject(Filters);
  private readonly issues = inject(Issues);
  private readonly sprints = inject(Sprints);
  protected readonly words = count;
  protected readonly day = shortDay;
  protected readonly ways = [{ value: 'none', label: 'No lanes' }, { value: 'person', label: 'A lane per person' }, { value: 'epic', label: 'A lane per epic' }];
  protected readonly by = signal<Lanes>('none');
  protected readonly folded = signal<readonly string[]>([]);
  protected readonly collapsed = signal<readonly string[]>([]);
  protected readonly completing = signal(false);

  protected readonly sprint = this.sprints.running;
  protected readonly inSprint = computed(() => this.issues.work().filter(({ sprint }) => sprint === this.sprint()?.id));
  protected readonly all = computed(() => pointsOf(this.inSprint()));
  protected readonly done = computed(() => pointsOf(this.inSprint().filter((issue) => this.issues.isDone(issue))));
  protected readonly left = computed(() => daysBetween(today(), this.sprint()!.to!));
  protected readonly leftText = computed(() => (this.left() < 0 ? `${count(-this.left(), 'day')} over` : this.left() === 0 ? 'Ends today' : `${count(this.left(), 'day')} left`));

  /** A limit holds for the whole board, so a lane does not show one. */
  protected readonly columns = computed(() => this.project.statuses().map(({ id, name, limit }) => ({ id, title: name, wipLimit: this.by() === 'none' && !this.filters.any() ? limit : null })));
  private readonly shown = computed(() => this.inSprint().filter(this.filters.test()));
  protected readonly cards = computed(() => cardsOf(this.shown()));
  protected readonly lanes = computed<readonly Lane[]>(() => {
    const shown = this.shown();
    if (this.by() === 'none') return [{ id: 'all', name: 'Board', start: {}, cards: this.cards() }];
    const lanes: readonly Lane[] = this.by() === 'person'
      ? [...this.project.people.map(({ id, name }) => ({ id, name, person: id, start: { assignee: id }, cards: cardsOf(shown.filter(({ assignee }) => assignee === id)) })), { id: 'nobody', name: 'Nobody yet', person: null, start: {}, cards: cardsOf(shown.filter(({ assignee }) => !assignee)) }]
      : [...this.issues.epics().map(({ key, title, color }) => ({ id: key, name: title, color, start: { epic: key }, cards: cardsOf(shown.filter(({ epic }) => epic === key)) })), { id: 'none', name: 'Without an epic', start: {}, cards: cardsOf(shown.filter(({ epic }) => !epic)) }];
    return lanes.filter(({ cards }) => cards.length);
  });

  protected fold(id: string): void {
    this.folded.update((all) => (all.includes(id) ? all.filter((own) => own !== id) : [...all, id]));
  }

  protected move(lane: Lane, { cardId, fromColumn, toColumn, toIndex }: KanbanMove): void {
    const others = (cardsByColumn(this.columns(), lane.cards).get(toColumn) ?? []).filter(({ id }) => id !== cardId);
    const before = others[toIndex]?.id;
    const undo = this.issues.move([cardId], { status: toColumn }, before ?? others.at(-1)?.id ?? null, !before);
    if (fromColumn === toColumn) return;
    const open = this.issues.under(cardId).filter((own) => !this.issues.isDone(own));
    const { name, group } = this.project.status(toColumn);
    if (group === 'done' && open.length) this.project.say(`${cardId} is ${name.toLowerCase()}, but ${count(open.length, 'part')} ${open.length === 1 ? 'is' : 'are'} not`, { label: 'Finish them too', run: () => this.issues.set(open.map(({ key }) => key), { status: toColumn }, `${count(open.length, 'part')} finished`) });
    else this.project.undoable(`${cardId} moved to ${name}`, undo);
  }
}

const cardsOf = (issues: readonly Issue[]): readonly KanbanCard[] => issues.map(({ key, status, title }) => ({ id: key, columnId: status, title }));
