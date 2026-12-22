import { Component } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Breadcrumb } from '@openng/optimus-ui/breadcrumb';
import { OxBreadcrumbOverflow } from 'optimus-ext/breadcrumb-overflow';

const TRAIL: readonly MenuItem[] = [
  { label: 'Home', url: '#' },
  { label: 'Projects', url: '#' },
  { label: 'Apollo', url: '#' },
  { label: 'Backend', url: '#' },
  { label: 'Services', url: '#' },
  { label: 'Billing', url: '#' },
  { label: 'Invoices' },
];

/**
 * Basic
 * Give the whole trail to `oxOverflow`: past `oxOverflowMax` levels the middle folds into a *...* item that lists them.
 */
@Component({
  selector: 'ox-demo-breadcrumb-overflow-basic',
  imports: [Breadcrumb, OxBreadcrumbOverflow],
  template: `<p-breadcrumb [oxOverflow]="trail" [oxOverflowMax]="4" />`,
})
export class BreadcrumbOverflowBasicDemo {
  readonly trail = TRAIL;
}

/**
 * Narrow pane
 * A trail that does not fit its width folds too, even under the maximum.
 */
@Component({
  selector: 'ox-demo-breadcrumb-overflow-narrow',
  imports: [Breadcrumb, OxBreadcrumbOverflow],
  template: `
    <div style="width: 260px">
      <p-breadcrumb [oxOverflow]="trail" [oxOverflowMax]="10" />
    </div>
  `,
})
export class BreadcrumbOverflowNarrowDemo {
  readonly trail = TRAIL;
}
