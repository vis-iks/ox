import { Component, input } from '@angular/core';
import type { Change } from './changes';

const LOOKS = { add: { icon: 'pi pi-plus', after: ' is new' }, remove: { icon: 'pi pi-minus', after: ' is gone' }, change: { icon: 'pi pi-pencil', after: '' } } as const;

/** What is different, in words. */
@Component({
  selector: 'ox-monitoring-changes',
  template: `
    <ul>
      @for (own of changes(); track $index) { <li [class]="own.kind"><i [class]="looks[own.kind].icon" aria-hidden="true"></i><span>{{ own.text }}{{ looks[own.kind].after }}</span></li> }
      @empty { <li class="none">Nothing is different</li> }
    </ul>
  `,
  styles: `
    :host { display: block; }
    ul { display: grid; gap: 0.375rem; margin: 0; padding: 0.625rem 0.75rem; list-style: none; font-size: 0.875rem; }
    li { display: flex; align-items: baseline; gap: 0.625rem; overflow-wrap: anywhere; }
    i { flex: none; color: var(--p-text-muted-color); font-size: 0.75rem; }
    .add i { color: light-dark(var(--p-green-600), var(--p-green-400)); }
    .remove i { color: light-dark(var(--p-red-600), var(--p-red-400)); }
    .none { color: var(--p-text-muted-color); }
  `,
})
export class ChangeList {
  readonly changes = input.required<readonly Change[]>();
  protected readonly looks = LOOKS;
}
