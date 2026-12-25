import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { TableModule } from '@openng/optimus-ui/table';
import { OxColumnManager } from 'optimus-ext/column-manager';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Book } from './book';
import { COLUMNS, type Column, fileName, rowsOf, textOf } from './columns';
import { download, toCsv } from './csv';
import { Desk } from './desk';
import { FilterBar } from './filter-bar';
import type { Search } from './filters';
import { Log } from './log';
import { LOOK } from './look';
import type { Company, Contact, Deal, RecordKind } from './model';
import { ACTIVITIES, RECORDS } from './names';
import { Picture, RecordLink } from './parts';
import { Pick } from './pick';
import { Selection } from './selection';
import { count, dayWord, money, shortDay, today } from './words';

/** Records of one kind in a table: sort it, choose the columns, change a value on the spot or many at once, and take it along as a file. */
@Component({
  selector: 'ox-crm-table',
  imports: [Button, FilterBar, OxColumnManager, OxEmptyState, OxFocusBack, OxTimeAgo, Pick, Picture, Popover, RecordLink, TableModule],
  template: `
    <ox-crm-filter-bar [search]="search()" [placeholder]="hint()">
      <span class="muted small number">{{ total() }}</span>
      <span class="line acts">
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-sliders-h" label="Columns" (onClick)="chooser.toggle($event)" />
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-download" ariaLabel="Save as a file" title="Save as a file" [disabled]="!rows().length" (onClick)="save()" />
        <ng-content />
      </span>
      <p-popover #chooser appendTo="body" ariaLabel="Columns"><div class="chooser"><ox-column-manager [columns]="columns()" (onChange)="choose($any($event.columns))" (onReset)="chosen.set({})" /></div></p-popover>
    </ox-crm-filter-bar>
    @if (rows().length) {
      <p-table class="table" size="small" dataKey="ref" sortField="name" [sortOrder]="1" [scrollable]="true" scrollHeight="flex" [value]="$any(rows())" [rowTrackBy]="byRef" [selection]="picked()" (selectionChange)="pick($event)">
        <ng-template #header>
          <tr>
            <th class="check"><p-tableHeaderCheckbox ariaLabel="Select all" /></th>
            <th pSortableColumn="name" class="first">{{ kinds[kind()].name }} <p-sortIcon field="name" /></th>
            @for (own of shown(); track own.id) { <th class="wide" [class.end]="own.kind === 'money' || own.kind === 'number'" [pSortableColumn]="own.id">{{ own.label }} <p-sortIcon [field]="own.id" /></th> }
          </tr>
        </ng-template>
        <ng-template #body let-row>
          <tr>
            <td class="check"><p-tableCheckbox [value]="row" [ariaLabel]="'Select ' + row.name" /></td>
            <td class="first"><span class="line"><ox-crm-picture class="small" [ref]="row.ref" /><a class="link name cut" [oxRecord]="row.ref" [title]="row.name">{{ row.name }}</a></span></td>
            @for (own of shown(); track own.id) {
              <td class="wide" [class.end]="own.kind === 'money' || own.kind === 'number'" [class.mail]="own.kind === 'email'">
                @switch (own.kind) {
                  @case ('pick') { <ox-crm-pick named [field]="$any(own.id)" [ref]="row.ref" [record]="row.record" /> }
                  @case ('record') { @if (row.record.company; as id) { <a class="link cut block" [oxRecord]="$any('company/' + id)">{{ row[own.id] }}</a> } }
                  @case ('money') { <span class="number" [class.muted]="!row[own.id]">{{ row[own.id] ? euros(row[own.id]) : '–' }}</span> }
                  @case ('number') { <span class="number">{{ row[own.id] }}</span> }
                  @case ('day') { @if (row[own.id]; as day) { <span [class.late]="day < now && !row.record.closed">{{ short(day) }}</span> } }
                  @case ('ago') { @if (row[own.id]; as at) { <ox-time-ago class="muted" [at]="at" /> } @else { <span class="muted">Never</span> } }
                  @case ('email') { @if (row[own.id]) { <a class="link cut block" [href]="'mailto:' + row[own.id]">{{ row[own.id] }}</a> } }
                  @case ('phone') { @if (row[own.id]) { <a class="link" [href]="'tel:' + row[own.id].split(' ').join('')">{{ row[own.id] }}</a> } }
                  @case ('next') {
                    @if (log.next(row.ref); as next) { <span class="line" [title]="next.title"><i [class]="activities[next.kind].icon" class="muted" aria-hidden="true"></i><span class="cut" [class.late]="next.due!.slice(0, 10) < now">{{ word(next.due!) }}</span></span> }
                    @else if (!row.record.closed) { <span class="soon">Nothing</span> }
                  }
                  @default { <span class="cut block">{{ row[own.id] }}</span> }
                }
              </td>
            }
          </tr>
        </ng-template>
      </p-table>
    } @else if (search().any()) {
      <ox-empty-state icon="pi pi-filter-slash" title="Nothing fits" text="Take something out of the search, or start again." actionLabel="Show everything" (onAction)="search().clear()" />
    } @else {
      <ox-empty-state [icon]="kinds[kind()].icon" [title]="'No ' + kinds[kind()].page + ' yet'" text="Add the first one." [actionLabel]="'New ' + kinds[kind()].name.toLowerCase()" (onAction)="desk.creating.set({ kind: kind() })" />
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; flex-direction: column; gap: 1rem; flex: 1; min-height: 0; }
      .table { display: block; flex: 1; min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; --p-datatable-body-cell-sm-padding: 0.25rem 0.5rem; }
      th { white-space: nowrap; }
      .check { width: 2.75rem; }
      /* Takes the room that is left; the other columns are as wide as what is in them. */
      .first { width: 100%; min-width: 12.5rem; max-width: 12.5rem; }
      .name { font-weight: 500; }
      .wide { max-width: 13rem; white-space: nowrap; }
      /* The words of a value line up with the head; its ground sticks out. */
      td ox-crm-pick { max-width: none; margin-inline-start: -0.375rem; }
      .mail { max-width: 11rem; }
      .block { display: block; }
      .end { text-align: end; }
      .late { color: var(--p-red-500); font-weight: 500; }
      .soon { color: var(--p-orange-500); font-weight: 500; }
      .chooser { width: 16rem; }
    `,
  ],
})
export class RecordsTable {
  protected readonly desk = inject(Desk);
  protected readonly log = inject(Log);
  private readonly book = inject(Book);
  private readonly selection = inject(Selection);
  readonly kind = input.required<RecordKind>();
  readonly search = input.required<Search<Deal> | Search<Contact> | Search<Company>>();
  readonly hint = input('Search');
  protected readonly kinds = RECORDS;
  protected readonly activities = ACTIVITIES;
  protected readonly euros = money;
  protected readonly short = shortDay;
  protected readonly word = dayWord;
  protected readonly now = today();
  protected readonly byRef = (_: number, row: { readonly ref: string }): string => row.ref;
  /** The columns you chose, per kind. */
  protected readonly chosen = signal<Partial<Record<RecordKind, readonly Column[]>>>({});
  protected readonly columns = computed(() => this.chosen()[this.kind()] ?? COLUMNS[this.kind()]);
  protected readonly shown = computed(() => this.columns().filter(({ visible }) => visible));
  protected readonly rows = computed(() => rowsOf(this.kind(), this.search().shown(), { book: this.book, desk: this.desk, log: this.log }));
  protected readonly total = computed(() => count(this.rows().length, RECORDS[this.kind()].name.toLowerCase(), RECORDS[this.kind()].page));
  protected readonly picked = computed(() => this.rows().filter(({ ref }) => this.selection.refs().includes(ref)));

  protected choose(columns: readonly Column[]): void {
    this.chosen.update((all) => ({ ...all, [this.kind()]: columns }));
  }
  protected pick(rows: readonly { readonly ref: never }[] | null): void {
    this.selection.refs.set((rows ?? []).map(({ ref }) => ref));
  }
  protected save(): void {
    const columns = this.shown();
    const rows = this.rows().map((row) => [row.name, ...columns.map((column) => textOf(row, column, this.desk))]);
    const name = fileName(RECORDS[this.kind()].page);
    download(name, toCsv([['Name', ...columns.map(({ label }) => label)], ...rows]));
    this.desk.say(`${this.total()} saved in ${name}`);
  }
}
