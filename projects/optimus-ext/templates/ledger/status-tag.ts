import { Component, computed, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import type { InvoiceStatus } from './model';

const STATUS: Readonly<Record<InvoiceStatus, { readonly name: string; readonly severity: 'secondary' | 'info' | 'warn' | 'danger' | 'success' }>> = {
  draft: { name: 'Draft', severity: 'secondary' },
  open: { name: 'Sent', severity: 'info' },
  partly: { name: 'Partly paid', severity: 'info' },
  late: { name: 'Late', severity: 'danger' },
  paid: { name: 'Paid', severity: 'success' },
  credited: { name: 'Taken back', severity: 'secondary' },
  credit: { name: 'Credit note', severity: 'secondary' },
};

/** Where an invoice stands. */
@Component({
  selector: 'ox-ledger-status',
  imports: [Tag],
  template: `<p-tag [value]="own().name" [severity]="own().severity" />`,
  styles: `p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }`,
})
export class StatusTag {
  readonly status = input.required<InvoiceStatus>();
  protected readonly own = computed(() => STATUS[this.status()]);
}
