import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { TableModule } from '@openng/optimus-ui/table';
import { type ColumnManagerItem, OxColumnManager } from 'optimus-ext/column-manager';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { BulkBar } from './bulk-bar';
import { FilterBar } from './filter-bar';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue } from './model';
import { PRIORITY_ORDER } from './names';
import type { Field } from './options';
import { IssueLinkTo, KindIcon, LabelTag, Stuck } from './parts';
import { Pick } from './pick';
import { Project } from './project';
import { Selection } from './selection';
import { Sprints } from './sprints';
import { count, dueLook, shortDay } from './words';

const column = (id: string, label: string, visible = true): ColumnManagerItem => ({ id, label, visible });
const COLUMNS: readonly ColumnManagerItem[] = [column('status', 'Status'), column('assignee', 'Who does it'), column('priority', 'Priority'), column('points', 'Points'), column('sprint', 'Sprint'), column('due', 'Ready by'), column('epic', 'Epic', false), column('labels', 'Labels', false), column('made', 'Made', false)];
const PICKS: readonly string[] = ['status', 'assignee', 'priority', 'points', 'sprint', 'epic'] satisfies readonly Field[];

/** Every issue in a table: sort it, choose the columns, change a value on the spot or many at once. */
@Component({
  selector: 'ox-tracker-list',
  imports: [BulkBar, Button, FilterBar, IssueLinkTo, KindIcon, LabelTag, OxColumnManager, OxEmptyState, OxFocusBack, OxTimeAgo, Pick, Popover, Stuck, TableModule],
  template: `
    <ox-tracker-filter-bar>
      <span class="muted small number">{{ words(rows().length, 'issue') }}</span>
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-sliders-h" label="Columns" (onClick)="chooser.toggle($event)" />
      <p-popover #chooser appendTo="body" ariaLabel="Columns"><div class="chooser"><ox-column-manager [columns]="columns()" (onChange)="columns.set($event.columns)" (onReset)="columns.set(defaults)" /></div></p-popover>
    </ox-tracker-filter-bar>
    @if (rows().length) {
      <p-table class="table" size="small" dataKey="key" sortField="number" [sortOrder]="-1" [scrollable]="true" scrollHeight="flex" [value]="$any(rows())" [rowTrackBy]="byKey" [selection]="picked()" (selectionChange)="pick($event)">
        <ng-template #header>
          <tr>
            <th class="check"><p-tableHeaderCheckbox ariaLabel="Select all" /></th>
            <th pSortableColumn="number" class="first">Issue <p-sortIcon field="number" /></th>
            @for (own of shown(); track own.id) { @if (own.id === 'labels') { <th>Labels</th> } @else { <th [pSortableColumn]="own.id" class="wide">{{ own.label }} <p-sortIcon [field]="own.id" /></th> } }
          </tr>
        </ng-template>
        <ng-template #body let-row>
          <tr [class.open]="project.place().issue === row.key">
            <td class="check"><p-tableCheckbox [value]="row" [ariaLabel]="'Select ' + row.key" /></td>
            <td class="first"><span class="line"><ox-tracker-kind [kind]="row.issue.kind" /><span class="muted small key" [class.done]="issues.isDone(row.issue)">{{ row.key }}</span><a class="link cut" [oxIssue]="row.key" [title]="row.issue.title">{{ row.issue.title }}</a><ox-tracker-stuck [issue]="row.issue" /></span></td>
            @for (own of shown(); track own.id) {
              <td class="wide">
                @if (picks.includes(own.id)) { <ox-tracker-pick named [field]="$any(own.id)" [issue]="row.issue" /> }
                @else if (own.id === 'due') { <span [class]="look(row.issue)">{{ row.due ? day(row.due) : '' }}</span> }
                @else if (own.id === 'labels') { <span class="line">@for (id of row.issue.labels; track id) { <ox-tracker-label [id]="id" /> }</span> }
                @else { <ox-time-ago class="muted" [at]="row.made" /> }
              </td>
            }
          </tr>
        </ng-template>
      </p-table>
    } @else { <ox-empty-state icon="pi pi-filter-slash" title="Nothing fits" text="Take something out of the search, or start again." actionLabel="Show everything" (onAction)="filters.clear()" /> }
    <ox-tracker-bulk />
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; min-height: 0; }
      .table { display: block; flex: 1; min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; --p-datatable-body-cell-sm-padding: 0.25rem 0.5rem; }
      th { white-space: nowrap; }
      .check { width: 2.75rem; }
      /* Takes the room that is left; the other columns are as wide as what is in them. */
      .first { width: 100%; min-width: 17rem; max-width: 17rem; }
      .wide { max-width: 13rem; white-space: nowrap; }
      .key { flex: none; min-width: 3.5rem; }
      .key.done { text-decoration: line-through; }
      tr.open > td { background: var(--p-highlight-background); }
      .late { color: var(--p-red-500); font-weight: 500; }
      .soon { color: var(--p-orange-500); font-weight: 500; }
      .chooser { width: 16rem; }
    `,
  ],
})
export class ListPage {
  protected readonly project = inject(Project);
  protected readonly issues = inject(Issues);
  protected readonly filters = inject(Filters);
  private readonly sprints = inject(Sprints);
  private readonly selection = inject(Selection);
  protected readonly words = count;
  protected readonly day = shortDay;
  protected readonly picks = PICKS;
  protected readonly defaults = COLUMNS;
  protected readonly columns = signal(COLUMNS);
  protected readonly shown = computed(() => this.columns().filter(({ visible }) => visible));
  protected readonly byKey = (_: number, row: { readonly key: string }): string => row.key;

  /** What the table sorts by, beside the issue itself: a priority by its weight and a status by its column, not by their letters. */
  protected readonly rows = computed(() => {
    const order = this.project.statuses().map(({ id }) => id);
    return this.filters.shown().map((issue) => ({
      issue, key: issue.key, number: Number(issue.key.split('-')[1]), status: order.indexOf(issue.status), priority: PRIORITY_ORDER.indexOf(issue.priority), points: issue.points, due: issue.due, made: issue.made,
      assignee: issue.assignee && this.project.person(issue.assignee).name, sprint: this.sprints.get(issue.sprint)?.name ?? null, epic: this.issues.get(issue.epic)?.title ?? null,
    }));
  });
  protected readonly picked = computed(() => this.rows().filter(({ key }) => this.selection.keys().includes(key)));

  protected look(issue: Issue): string {
    return dueLook(issue.due, this.issues.isDone(issue)) ?? '';
  }
  protected pick(rows: readonly { readonly key: string }[] | null): void {
    this.selection.set((rows ?? []).map(({ key }) => key));
  }
}
