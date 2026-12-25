import { Component, inject, input, model } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Alerts } from './alerts';
import { MatcherRow, nextMatcher } from './matcher-row';
import type { Matcher } from './model';

/** Which alerts are meant, by their labels. All conditions have to fit. */
@Component({
  selector: 'ox-monitoring-label-matchers',
  imports: [Button, MatcherRow],
  template: `
    @for (one of matchers(); track $index) { <ox-monitoring-matcher [matcher]="one" [known]="alerts.known()" (matcherChange)="set($index, $event)" (removed)="set($index, null)" /> }
    @if (!matchers().length) { <span class="muted">{{ none() }}</span> }
    <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="matchers().length ? 'And' : 'Add a condition'" (onClick)="add()" />
  `,
  styles: `:host { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; min-width: 0; } .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }`,
})
export class LabelMatchers {
  protected readonly alerts = inject(Alerts);
  readonly matchers = model.required<readonly Matcher[]>();
  /** What it means without a condition. */
  readonly none = input('Every alert');

  protected add(): void {
    this.matchers.update((all) => [...all, nextMatcher(all, this.alerts.known())]);
  }
  protected set(at: number, to: Matcher | null): void {
    this.matchers.update((all) => all.flatMap((own, one) => (one !== at ? [own] : to ? [to] : [])));
  }
}
