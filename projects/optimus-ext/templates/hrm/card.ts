import { Component, booleanAttribute, input } from '@angular/core';
import { LOOK } from './look';

/** A box of somebody's page: a title, what you can do, and what it says. */
@Component({
  selector: 'ox-hrm-card',
  template: `<header><h3 class="grow">{{ title() }}</h3><ng-content select="[acts]" /></header><div [class.body]="!flush()"><ng-content /></div>`,
  styles: [LOOK, `:host { display: block; background: var(--p-content-background); } header ::ng-deep > p-button:last-child:has(> .p-button-text) { margin-inline-end: -0.625rem; } .body { padding: 0.875rem 1rem 1rem; }`],
  host: { class: 'box', role: 'region', '[attr.aria-label]': 'title()' },
})
export class Card {
  readonly title = input.required<string>();
  /** Without room around it: for rows that go from side to side. */
  readonly flush = input(false, { transform: booleanAttribute });
}
