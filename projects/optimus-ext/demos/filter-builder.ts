import { Component, computed, signal } from '@angular/core';
import { type Query, type QueryField, EMPTY_QUERY, formatQuery, parseQuery } from 'optimus-ext/query';
import { OxFilterBuilder } from 'optimus-ext/filter-builder';

interface Ticket {
  readonly status: string;
  readonly points: number;
  readonly title: string;
  readonly created: string;
}

const FIELDS: readonly QueryField<Ticket>[] = [
  { key: 'status', label: 'Status', type: 'enum', options: ['open', 'in-progress', 'closed'], value: (t) => t.status },
  { key: 'points', label: 'Points', type: 'number', value: (t) => t.points },
  { key: 'title', label: 'Title', type: 'text', value: (t) => t.title },
  { key: 'created', label: 'Created', type: 'date', value: (t) => t.created },
];

/**
 * Basic
 * Rows of field, operator and value, joined by *All* or *Any*; *Apply* sets `[(query)]`, which is the same query the search box's text syntax reads.
 */
@Component({
  selector: 'ox-demo-filter-builder-basic',
  imports: [OxFilterBuilder],
  template: `
    <ox-filter-builder [fields]="fields" [(query)]="query" />
    <p>{{ text() || 'No filter applied' }}</p>
  `,
})
export class FilterBuilderBasicDemo {
  readonly fields = FIELDS;
  readonly query = signal<Query>(EMPTY_QUERY);
  readonly text = computed(() => formatQuery(this.query()));
}

/**
 * Prefilled
 * Start from a query (here parsed from text), with `dateFormat` and `firstDayOfWeek` for the date pickers and `texts` for your own words.
 */
@Component({
  selector: 'ox-demo-filter-builder-prefilled',
  imports: [OxFilterBuilder],
  template: `<ox-filter-builder [fields]="fields" [(query)]="query" dateFormat="dd-mm-yy" [firstDayOfWeek]="0" [texts]="{ apply: 'Show tickets' }" />`,
})
export class FilterBuilderPrefilledDemo {
  readonly fields = FIELDS;
  readonly query = signal<Query>(parseQuery('status:open points:>3'));
}
