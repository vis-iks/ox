import { Component, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { BulkBar } from './bulk-bar';
import { Desk } from './desk';
import { Filters } from './filters';
import { RecordsTable } from './records-table';

/** Everybody you know, and a file with more of them. */
@Component({
  selector: 'ox-crm-people',
  imports: [BulkBar, Button, RecordsTable],
  template: `
    <ox-crm-table kind="person" hint="Search, or is: role: added:" [search]="filters.people"><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-file-import" label="From a file" (onClick)="desk.importing.set(true)" /></ox-crm-table>
    <ox-crm-bulk />
  `,
  styles: `:host { display: flex; flex-direction: column; height: 100%; min-height: 0; }`,
})
export class PeoplePage {
  protected readonly desk = inject(Desk);
  protected readonly filters = inject(Filters);
}
