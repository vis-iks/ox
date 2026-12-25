import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { download, toCsv } from './csv';
import { LOOK } from './look';
import type { Person } from './model';
import { CONTRACTS } from './names';
import { Office } from './office';
import { PersonLink, Today } from './parts';
import { Staff } from './staff';
import { count, daysBetween, longDay, money, people, shortDay, today } from './words';

/** Everybody in rows, to sort, to save as a file, and for the office to change several at once. */
@Component({
  selector: 'ox-hrm-table',
  imports: [Button, OxItemPicker, OxSelectionBar, PersonLink, TableModule, Today],
  template: `
    <p-table class="table" size="small" dataKey="id" sortField="name" [sortOrder]="1" [scrollable]="true" scrollHeight="flex" [value]="$any(rows())" [selection]="picked()" (selectionChange)="ticked.set(ids($event))">
      <ng-template #header>
        <tr>
          @if (hr()) { <th class="check"><p-tableHeaderCheckbox ariaLabel="Select all" /></th> }
          @for (own of heads(); track own.id) { <th [class.first]="own.id === 'name'" [class.end]="own.end" [pSortableColumn]="own.id">{{ own.name }} <p-sortIcon [field]="own.id" /></th> }
        </tr>
      </ng-template>
      <ng-template #body let-row>
        <tr>
          @if (hr()) { <td class="check"><p-tableCheckbox [value]="row" [ariaLabel]="'Select ' + row.name" /></td> }
          <td class="first"><ox-hrm-person small [id]="row.id" /></td>
          <td>{{ row.role }}</td>
          <td>{{ row.team }}</td>
          <td class="lead"><ox-hrm-person small bare [id]="row.own.lead" /></td>
          <td><ox-hrm-today class="muted" [id]="row.id" /></td>
          <td class="number" [title]="day(row.started)">{{ row.started > now ? 'from ' + short(row.started) : length(row) }}</td>
          <td class="number end">{{ row.hours }}</td>
          @if (hr()) {
            <td>{{ row.contract }}@if (row.own.until) { <span class="muted number"> until {{ short(row.own.until) }}</span> }</td>
            <td class="number end">{{ euros(row.pay) }}</td>
          }
        </tr>
      </ng-template>
    </p-table>
    @if (hr()) {
      <ox-selection-bar floating [count]="ticked().length" (onClear)="ticked.set([])">
        <ox-item-picker label="Lead" icon="pi pi-user" [items]="leads()" [selected]="[]" (selectedChange)="lead($event[0])" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-envelope" label="Mail" (onClick)="mail()" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-download" label="Save as a file" (onClick)="save()" />
      </ox-selection-bar>
    }
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    .table { display: block; flex: 1; min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; --p-datatable-body-cell-sm-padding: 0.375rem 0.625rem; --p-datatable-header-cell-sm-padding: 0.5rem 0.625rem; }
    th, td { white-space: nowrap; }
    .check { width: 2.75rem; }
    .first { min-width: 12rem; }
    .lead { min-width: 7.5rem; }
    .end { text-align: end; }
    th.end ::ng-deep .p-datatable-column-header-content { justify-content: flex-end; }
  `],
})
export class PeopleTable {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly people = input.required<readonly Person[]>();
  protected readonly now = today();
  protected readonly euros = money;
  protected readonly short = shortDay;
  protected readonly day = longDay;
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly ticked = signal<readonly string[]>([]);
  protected readonly heads = computed(() => [
    { id: 'name', name: 'Name' }, { id: 'role', name: 'Job' }, { id: 'team', name: 'Team' }, { id: 'lead', name: 'Lead' }, { id: 'today', name: 'Today' }, { id: 'started', name: 'With us' }, { id: 'hours', name: 'Hours', end: true },
    ...(this.hr() ? [{ id: 'contract', name: 'Contract' }, { id: 'pay', name: 'Pay', end: true }] : []),
  ] as readonly { readonly id: string; readonly name: string; readonly end?: boolean }[]);
  protected readonly rows = computed(() => this.people().map((own) => ({ id: own.id, name: own.name, role: own.role, team: this.office.team(own.team).name, lead: own.lead ? this.staff.person(own.lead).name : '', today: this.office.where(this.staff.whereOn(own, this.now))?.name ?? '', started: own.started, hours: own.hours, contract: CONTRACTS[own.contract], pay: own.pay, own })));
  protected readonly picked = computed(() => this.rows().filter(({ id }) => this.ticked().includes(id)));
  protected readonly leads = computed(() => this.staff.here().filter(({ id }) => this.staff.under(id).length).map(({ id, name, role }) => ({ id, label: name, detail: role })));

  /** How long, in whole years or in months. */
  protected length({ started, own }: { readonly started: string; readonly own: Person }): string {
    const months = Math.floor(daysBetween(started, own.left ?? this.now) / 30.44);
    return months >= 12 ? count(Math.floor(months / 12), 'year') : months ? count(months, 'month') : 'New';
  }
  protected ids(rows: readonly { readonly id: string }[]): readonly string[] {
    return rows.map(({ id }) => id);
  }
  /** Nobody leads themselves, or somebody above them. */
  protected lead(lead: string | undefined): void {
    if (!lead) return;
    const ids = this.ticked().filter((id) => id !== lead && !this.staff.leads(id, lead));
    if (!ids.length) return this.office.say('That would go round in a circle');
    this.staff.set(ids, { lead }, `${this.staff.person(lead).name} leads ${people(ids.length)} more`);
    this.ticked.set([]);
  }
  protected mail(): void {
    location.href = `mailto:?bcc=${this.ticked().map((id) => this.staff.person(id).email).join(',')}`;
  }
  protected save(): void {
    const rows = this.picked().map(({ own, name, role, team, lead, started, hours, contract }) => [name, role, team, lead, own.email, own.phone, started, hours, contract, own.until]);
    download(`people-${this.now}.csv`, toCsv([['Name', 'Job', 'Team', 'Lead', 'Email', 'Phone', 'Began', 'Hours', 'Contract', 'Until'], ...rows]));
    this.office.say(`${count(rows.length, 'person', 'people')} saved`);
  }
}
