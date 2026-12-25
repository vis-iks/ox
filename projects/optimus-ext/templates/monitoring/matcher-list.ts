import { Component, input } from '@angular/core';
import type { Matcher } from './model';

const WAYS = { '=': 'is', '!=': 'is not', '=~': 'is one of', '!~': 'is none of' } as const;

/** Conditions to read: `team is payments`. */
@Component({
  selector: 'ox-monitoring-matchers',
  template: `@for (own of matchers(); track $index) { <span><b>{{ own.label }} {{ ways[own.op] }}</b>{{ own.value.split('|').join(', ') }}</span> } @empty { <em>{{ none() }}</em> }`,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.25rem; min-width: 0; font-size: 0.875rem; }
    span { display: inline-flex; flex-wrap: wrap; gap: 0 0.375rem; min-width: 0; padding: 0 0.375rem; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); color: var(--p-text-color); line-height: 1.5rem; overflow-wrap: anywhere; }
    b { color: var(--p-text-muted-color); font-weight: 400; }
    em { color: var(--p-text-muted-color); font-style: normal; line-height: 1.5rem; }
  `,
})
export class MatcherList {
  readonly matchers = input.required<readonly Matcher[]>();
  readonly none = input('Whatever is left');
  protected readonly ways = WAYS;
}
