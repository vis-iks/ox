import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { TableModule } from '@openng/optimus-ui/table';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { readsOf } from './data-talk';
import { Desk } from './desk';
import { LOOK } from './look';
import type { StatusId } from './model';
import { PageMenu } from './page-menu';
import { Pages } from './pages';
import { PageRef, PersonName, STATUSES, StatusTag } from './parts';
import { Shelf } from './shelf';
import { sum } from './words';

/** All pages of a space in rows, to sort, and to change several at once. */
@Component({
  selector: 'ox-wiki-space-pages',
  imports: [Button, FormsModule, InputText, OxItemPicker, OxSelectionBar, OxTimeAgo, PageRef, PersonName, StatusTag, TableModule],
  template: `
    <input pInputText pSize="small" type="search" placeholder="Find a page" aria-label="Find a page" [ngModel]="words()" (ngModelChange)="words.set($event)" />
    <p-table size="small" dataKey="id" sortField="order" [scrollable]="true" [value]="$any(rows())" [selection]="picked()" (selectionChange)="ticked.set(ids($event))">
      <ng-template #header>
        <tr>
          @if (writes()) { <th class="check"><p-tableHeaderCheckbox ariaLabel="Select all" /></th> }
          <th class="first" pSortableColumn="title">Page <p-sortIcon field="title" /></th>
          <th pSortableColumn="far">How far <p-sortIcon field="far" /></th>
          <th pSortableColumn="who">Looks after it <p-sortIcon field="who" /></th>
          <th>Labels</th>
          <th pSortableColumn="changed">Changed <p-sortIcon field="changed" /></th>
          <th class="end" pSortableColumn="reads">Read <p-sortIcon field="reads" /></th>
        </tr>
      </ng-template>
      <ng-template #body let-row>
        <tr>
          @if (writes()) { <td class="check"><p-tableCheckbox [value]="row" [ariaLabel]="'Select ' + row.title" /></td> }
          <td class="first" [style.--deep]="deep(row.level)"><ox-wiki-link class="row" [id]="row.id" /></td>
          <td><ox-wiki-status [status]="row.status" /></td>
          <td><ox-wiki-person small [id]="row.owner" /></td>
          <td class="muted small">{{ row.labels }}</td>
          <td class="muted"><ox-time-ago [at]="row.changed" /></td>
          <td class="end number">{{ row.reads }}</td>
        </tr>
      </ng-template>
      <ng-template #emptymessage><tr><td class="muted" colspan="7">No page has these words in its title.</td></tr></ng-template>
    </p-table>
    @if (writes()) {
      <ox-selection-bar floating [count]="ticked().length" (onClear)="ticked.set([])">
        <ox-item-picker label="How far" icon="pi pi-tag" [items]="statuses" [selected]="[]" (selectedChange)="status($event[0])" />
        <ox-item-picker label="Label" icon="pi pi-tags" [items]="labels()" [selected]="[]" (selectedChange)="label($event[0])" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrows-alt" label="Move…" (onClick)="desk.moving.set(ticked()); ticked.set([])" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-box" label="Archive" (onClick)="shelf.archive(ticked()); ticked.set([])" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="menu.remove(ticked()); ticked.set([])" />
      </ox-selection-bar>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
      input { justify-self: start; width: 14rem; }
      p-table { display: block; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; }
      th, td { white-space: nowrap; }
      td { height: 2.625rem; }
      .check { width: 2.75rem; }
      .first { min-width: 15rem; max-width: 24rem; }
      td.first ox-wiki-link { margin-inline-start: calc(var(--deep, 0) * 1.25rem); }
      .end { text-align: end; }
      th.end ::ng-deep .p-datatable-column-header-content { justify-content: flex-end; }
    `,
  ],
})
export class SpacePages {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  protected readonly menu = inject(PageMenu);
  readonly space = input.required<string>();
  protected readonly words = linkedSignal({ source: this.space, computation: () => '' });
  protected readonly ticked = signal<readonly string[]>([]);
  protected readonly statuses = STATUSES.map(({ id, name }) => ({ id, label: name }));
  protected readonly labels = computed(() => this.pages.labels().map((id) => ({ id, label: id })));
  protected readonly writes = computed(() => this.pages.mayAdd(this.space()));
  private readonly flat = computed(() => {
    const walk = (nodes: ReturnType<Pages['tree']>, level: number): readonly { id: string; level: number }[] => nodes.flatMap((own) => [{ id: own.id, level }, ...walk(own.children ?? [], level + 1)]);
    return walk(this.pages.tree(this.space()), 0).filter(({ id }) => this.pages.doc(id)!.state === 'live');
  });
  protected readonly rows = computed(() => this.flat().map(({ id, level }, order) => {
    const { title, status, owner, labels, changed } = this.pages.doc(id)!;
    return { id, level, order, title, status, far: STATUSES.findIndex((own) => own.id === status), owner, who: this.desk.person(owner).name, labels: labels.join(', '), changed, reads: sum(readsOf(id)) };
  }).filter(({ title }) => title.toLowerCase().includes(this.words().toLowerCase())));
  protected readonly picked = computed(() => this.rows().filter(({ id }) => this.ticked().includes(id)));

  /** While you look for something the levels say nothing. */
  protected deep(level: number): number {
    return this.words() ? 0 : level;
  }
  protected ids(rows: readonly { readonly id: string }[]): readonly string[] {
    return rows.map(({ id }) => id);
  }
  protected status(id: string): void {
    this.shelf.status(this.ticked(), id as StatusId);
    this.ticked.set([]);
  }
  protected label(id: string): void {
    this.shelf.label(this.ticked(), id, true);
    this.ticked.set([]);
  }
}
