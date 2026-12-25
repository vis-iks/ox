import { Component, inject } from '@angular/core';
import { BulkBar } from './bulk-bar';
import { Filters } from './filters';
import { RecordsTable } from './records-table';

/** The companies, with what they bought and what is still open. */
@Component({
  selector: 'ox-crm-companies',
  imports: [BulkBar, RecordsTable],
  template: `<ox-crm-table kind="company" hint="Search, or industry: city: people:" [search]="filters.companies" /><ox-crm-bulk />`,
  styles: `:host { display: flex; flex-direction: column; height: 100%; min-height: 0; }`,
})
export class CompaniesPage {
  protected readonly filters = inject(Filters);
}
