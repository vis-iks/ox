import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { type KanbanCard, type KanbanMove, OxKanban, OxKanbanCard } from 'optimus-ext/kanban';
import { STATES } from './data';
import { Desk } from './desk';
import { Filters } from './filters';
import { LOOK } from './look';
import type { Received, StateId } from './model';
import { ReportRow } from './report-row';
import { ReportView } from './report-view';
import { Reports } from './reports';

type Card = KanbanCard & { readonly own: Received };

/** Everything that came in, for the team: a list with the open one beside it, or a board. */
@Component({
  selector: 'ox-feedback-reports',
  imports: [Button, Filters, OxEmptyState, OxKanban, OxKanbanCard, ReportRow, ReportView],
  template: `
    @if (open(); as own) { @if (alone()) { <div class="one">@for (one of [own]; track one.id) { <ox-feedback-report [own]="one" /> }</div> } }
    @if (!open() || !alone()) {
      <ox-feedback-filters />
      @if (!reports.shown().length) { <ox-empty-state class="none" [kind]="reports.filtered() ? 'no-results' : 'empty'" (onAction)="clear()" /> }
      @else if (reports.view() === 'board') {
        <ox-kanban ariaLabel="Reports by state" [columns]="columns" [cards]="cards()" [selectedId]="null" (onMove)="move($event)" (onSelect)="desk.show('reports', $event)">
          <ng-template oxKanbanCard let-card><ox-feedback-report-row [own]="$any(card).own" [state]="false" /></ng-template>
        </ox-kanban>
      } @else {
        <div class="split">
          <nav aria-label="Reports">
            <ul>
              @for (own of reports.listed(); track own.id) { <li><button type="button" class="row" [class.now]="own.id === open()?.id" [attr.aria-current]="own.id === open()?.id ? 'true' : null" (click)="desk.show('reports', own.id)"><ox-feedback-report-row [own]="own" /></button></li> }
            </ul>
            @if (reports.put() && !reports.words().trim()) { <p-button size="small" severity="secondary" [text]="true" [label]="reports.closed() ? 'Hide what is done' : reports.put() + ' done or not now'" (onClick)="reports.closed.set(!reports.closed())" /> }
          </nav>
          @if (!screen.narrow()) {
            <div class="open">
              @if (open(); as own) { @for (one of [own]; track one.id) { <ox-feedback-report [own]="one" /> } } @else { <ox-empty-state kind="empty" icon="pi pi-inbox" title="Choose a report" /> }
            </div>
          }
        </div>
      }
    }
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; min-height: 0; }
    .one { overflow: auto; }
    .none { margin: auto; }
    ox-kanban { flex: 1; min-height: 0; }
    .split { display: grid; flex: 1; grid-template-columns: 22rem minmax(0, 1fr); min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; }
    .split:not(:has(.open)) { grid-template-columns: minmax(0, 1fr); }
    nav { min-height: 0; border-inline-end: 1px solid var(--p-content-border-color); overflow: auto; }
    nav > p-button { display: block; padding: 0.5rem; }
    .open { min-height: 0; padding: 1.25rem 1.5rem; overflow: auto; }
    .row { box-sizing: border-box; width: 100%; padding: 0.75rem 1rem; border: 0; border-bottom: 1px solid var(--p-content-border-color); background: none; color: inherit; font: inherit; cursor: pointer; }
    .row:hover { background: var(--p-content-hover-background); }
    .row:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .row.now { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .row.now ::ng-deep :is(.muted, .top > i) { color: inherit; }
  `],
})
export class ReportsPage {
  protected readonly reports = inject(Reports);
  protected readonly desk = inject(Desk);
  protected readonly screen = injectScreen();
  protected readonly columns = STATES.map(({ id, name }) => ({ id, title: name }));
  protected readonly cards = computed<readonly Card[]>(() => this.reports.shown().map((own) => ({ id: own.id, columnId: own.state, title: own.title, own })));
  /** Beside the list there is always one open. */
  protected readonly open = computed(() => this.reports.one(this.desk.place().report) ?? (this.alone() ? undefined : this.reports.listed()[0]));
  /** The report has the page to itself. */
  protected readonly alone = computed(() => this.screen.narrow() || this.reports.view() === 'board');

  protected move({ cardId, toColumn }: KanbanMove): void {
    this.reports.move(cardId, toColumn as StateId);
  }
  protected clear(): void {
    this.reports.words.set('');
    this.reports.kinds.set([]);
    this.reports.who.set(null);
  }
}
