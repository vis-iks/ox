import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { LOOK } from './look';
import type { Match, Matcher } from './model';

/** The labels there are, each with its values. */
export type Known = Readonly<Record<string, readonly string[]>>;
/** One more condition: a label that has none yet, with the first value there is, so that it gives something. */
export function nextMatcher(all: readonly Matcher[], known: Known): Matcher {
  const label = Object.keys(known).find((own) => !all.some((one) => one.label === own)) ?? Object.keys(known)[0] ?? '';
  return { label, op: '=', value: known[label]?.[0] ?? '' };
}
const WAYS = [{ id: '=', name: 'is' }, { id: '!=', name: 'is not' }, { id: '=~', name: 'is one of' }, { id: '!~', name: 'is none of' }];

/** One condition: a label, how, and which values. */
@Component({
  selector: 'ox-monitoring-matcher',
  imports: [Button, FormsModule, MultiSelect, Select],
  template: `
    @let own = matcher();
    <p-select size="small" appendTo="body" ariaLabel="Label" [options]="names()" [ngModelOptions]="alone" [ngModel]="own.label" (ngModelChange)="rename($event)" />
    <p-select size="small" appendTo="body" ariaLabel="How" optionLabel="name" optionValue="id" [options]="ways" [ngModelOptions]="alone" [ngModel]="own.op" (ngModelChange)="how($event)" />
    @if (several()) { <p-multiselect size="small" appendTo="body" ariaLabel="Values" placeholder="Choose" display="comma" [maxSelectedLabels]="3" [showHeader]="false" [options]="values()" [ngModelOptions]="alone" [ngModel]="picked()" (ngModelChange)="set({ value: ($event ?? []).join('|') })" /> }
    @else { <p-select size="small" appendTo="body" ariaLabel="Value" placeholder="Choose" [filter]="values().length > 9" [options]="values()" [ngModelOptions]="alone" [ngModel]="own.value" (ngModelChange)="set({ value: $event })" /> }
    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Without ' + own.label" (onClick)="removed.emit()" />
  `,
  styles: [LOOK, `:host { display: inline-flex; align-items: center; gap: 0.125rem; max-width: 100%; } :is(p-select, p-multiselect) { flex: 0 1 auto; min-width: 0; max-width: 16rem; } p-button { flex: none; margin-inline-start: -0.25rem; }`],
})
export class MatcherRow {
  readonly matcher = input.required<Matcher>();
  readonly known = input.required<Known>();
  readonly variables = input<readonly string[]>([]);
  readonly matcherChange = output<Matcher>();
  readonly removed = output<void>();
  /** It can stand in a form of somebody else. */
  protected readonly alone = { standalone: true };
  protected readonly ways = WAYS;
  protected readonly several = computed(() => this.matcher().op === '=~' || this.matcher().op === '!~');
  protected readonly names = computed(() => [...new Set([...Object.keys(this.known()), this.matcher().label])]);
  protected readonly picked = computed(() => this.matcher().value.split('|').filter(Boolean));
  /** The values there are, the variable with this name, and what is in the query already. */
  protected readonly values = computed(() => { const { label } = this.matcher(); return [...new Set([...(this.variables().includes(label) ? [`$${label}`] : []), ...(this.known()[label] ?? []), ...this.picked()])]; });

  protected set(patch: Partial<Matcher>): void {
    this.matcherChange.emit({ ...this.matcher(), ...patch });
  }
  protected rename(label: string): void {
    this.matcherChange.emit({ label, op: this.matcher().op, value: this.known()[label]?.[0] ?? '' });
  }
  protected how(op: Match): void {
    // From several values to one, the first stays.
    this.set({ op, value: op === '=' || op === '!=' ? (this.picked()[0] ?? '') : this.matcher().value });
  }
}
