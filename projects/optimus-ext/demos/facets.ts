import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { type FacetGroup, type FacetSelection, OxFacet, OxFacets } from 'optimus-ext/facets';
import { OxFacetsSwitch } from 'optimus-ext/facets-switch';

const GROUPS: readonly FacetGroup[] = [
  {
    key: 'brand',
    label: 'Brand',
    values: [
      { value: 'acme', label: 'Acme', count: 24 },
      { value: 'globex', label: 'Globex', count: 11 },
      { value: 'initech', label: 'Initech', count: 6 },
    ],
  },
  {
    key: 'color',
    label: 'Colour',
    values: [
      { value: 'red', label: 'Red', count: 9 },
      { value: 'blue', label: 'Blue', count: 7 },
      { value: 'green', label: 'Green', count: 0 },
    ],
  },
];

/**
 * Basic
 * Groups of values with counts, ticked to narrow a list; `[(selected)]` holds the ticked values per group key.
 */
@Component({
  selector: 'ox-demo-facets-basic',
  imports: [OxFacets, JsonPipe],
  template: `
    <ox-facets [groups]="groups" [(selected)]="selected" />
    <p>{{ selected() | json }}</p>
  `,
})
export class FacetsBasicDemo {
  readonly groups = GROUPS;
  readonly selected = signal<FacetSelection>({ brand: ['acme'] });
}

/**
 * Long lists
 * A group lists `limit` values then *Show more* (a ticked value never hides); one with more than `searchFrom` values gets a search field.
 */
@Component({
  selector: 'ox-demo-facets-long',
  imports: [OxFacets],
  template: `<ox-facets [groups]="groups" [(selected)]="selected" [limit]="3" [searchFrom]="6" togglePosition="end" />`,
})
export class FacetsLongDemo {
  readonly groups: readonly FacetGroup[] = [
    {
      key: 'city',
      label: 'City',
      values: ['Amsterdam', 'Utrecht', 'Ghent', 'Lisbon', 'Porto', 'Rotterdam', 'Antwerp', 'Brussels'].map((city, i) => ({ value: city, count: 20 - i })),
    },
  ];
  readonly selected = signal<FacetSelection>({ city: ['Brussels'] });
}

/**
 * Template
 * A group without `values` draws its own body with `oxFacet`, named by its `kind` or `key`; `ox-facets` keeps the heading, folding and *Clear*.
 */
@Component({
  selector: 'ox-demo-facets-template',
  imports: [OxFacets, OxFacet, OxFacetsSwitch],
  template: `
    <ox-facets [groups]="groups" [(selected)]="selected">
      <ng-template oxFacet="inStock" let-facet>
        <ox-facets-switch [label]="facet.label" [count]="18" [(checked)]="inStock" />
      </ng-template>
    </ox-facets>
  `,
})
export class FacetsTemplateDemo {
  readonly groups: readonly FacetGroup[] = [{ key: 'inStock', label: 'In stock only', heading: false }, ...GROUPS.slice(0, 1)];
  readonly selected = signal<FacetSelection>({});
  readonly inStock = signal(true);
}
