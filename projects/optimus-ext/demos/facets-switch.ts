import { Component, signal } from '@angular/core';
import { OxFacetsSwitch } from 'optimus-ext/facets-switch';

/**
 * Basic
 * A yes/no facet: a switch, its label and how many it would match; `[(checked)]` is its state.
 */
@Component({
  selector: 'ox-demo-facets-switch-basic',
  imports: [OxFacetsSwitch],
  template: `<ox-facets-switch label="In stock" [count]="18" [(checked)]="inStock" />`,
})
export class FacetsSwitchBasicDemo {
  readonly inStock = signal(true);
}

/**
 * Counts
 * A count of zero dims the facet; `null` shows no count at all.
 */
@Component({
  selector: 'ox-demo-facets-switch-counts',
  imports: [OxFacetsSwitch],
  template: `
    <ox-facets-switch label="Free shipping" [count]="0" [(checked)]="shipping" />
    <ox-facets-switch label="On sale" [(checked)]="sale" />
  `,
})
export class FacetsSwitchCountsDemo {
  readonly shipping = signal(false);
  readonly sale = signal(false);
}
