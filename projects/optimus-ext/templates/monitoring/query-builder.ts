import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { type Build, inWords, startWith, toBuild, toText } from './builder';
import type { FunctionName, GroupName } from './language';
import { LOOK } from './look';
import { type Known, MatcherRow, nextMatcher } from './matcher-row';
import { METRICS, labelNamesOf, labelValuesOf, metricOf } from './metrics';
import type { Matcher } from './model';

const LOOKS: Readonly<Record<'counter' | 'gauge', readonly { readonly id: FunctionName | null; readonly name: string }[]>> = {
  counter: [{ id: 'rate', name: 'Per second' }, { id: 'increase', name: 'How many in a window' }, { id: null, name: 'As it is counted' }],
  gauge: [{ id: null, name: 'As it is' }, { id: 'avg_over_time', name: 'Average of a window' }, { id: 'min_over_time', name: 'Lowest of a window' }, { id: 'max_over_time', name: 'Highest of a window' }],
};
const WINDOWS = [{ id: '$__interval', name: 'That fits the zoom' }, { id: '1m', name: '1 minute' }, { id: '5m', name: '5 minutes' }, { id: '15m', name: '15 minutes' }, { id: '1h', name: '1 hour' }, { id: '1d', name: '1 day' }, { id: '$__range', name: 'All that is on screen' }];
const TOGETHER: readonly { readonly id: GroupName | null; readonly name: string }[] = [{ id: null, name: 'Each line by itself' }, { id: 'sum', name: 'Sum' }, { id: 'avg', name: 'Average' }, { id: 'min', name: 'Lowest' }, { id: 'max', name: 'Highest' }, { id: 'count', name: 'How many lines' }];
const QUANTILES = [{ id: 0.5, name: 'Half stay under' }, { id: 0.9, name: '90% stay under' }, { id: 0.95, name: '95% stay under' }, { id: 0.99, name: '99% stay under' }];
let made = 0;

/** A query as a form, for whoever does not know the language: choose what, which, and what to do with it. */
@Component({
  selector: 'ox-monitoring-query-builder',
  imports: [Button, FormsModule, InputNumber, MatcherRow, MultiSelect, Select],
  template: `
    @if (build(); as own) {
      <div class="fields">
        <div class="field wide"><label [for]="id + '-metric'">Metric</label>
          <p-select [inputId]="id + '-metric'" size="small" fluid appendTo="body" placeholder="Choose what to look at" [filter]="true" filterBy="name,help" optionLabel="name" optionValue="name" [options]="metrics" [ngModel]="own.metric || null" (ngModelChange)="begin($event)">
            <ng-template #item let-one><span class="option"><span class="code">{{ one.name }}</span><span class="small muted">{{ one.help }}</span></span></ng-template>
          </p-select>
        </div>
        @if (own.metric) {
          <div class="field wide"><span class="label">Only where</span>
            <div class="matchers">
              @for (one of own.matchers; track $index) { <ox-monitoring-matcher [matcher]="one" [known]="known()" [variables]="variables()" (matcherChange)="setMatcher($index, $event)" (removed)="setMatcher($index, null)" /> }
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="own.matchers.length ? 'And' : 'Choose which'" (onClick)="addMatcher()" />
            </div>
          </div>
          <div class="field"><label [for]="id + '-look'">Look at it</label><p-select [inputId]="id + '-look'" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="looks()" [ngModel]="own.look" (ngModelChange)="set({ look: $event })" /></div>
          @if (own.look) { <div class="field"><label [for]="id + '-window'">Window</label><p-select [inputId]="id + '-window'" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="windows()" [ngModel]="own.window" (ngModelChange)="set({ window: $event })" /></div> }
          <div class="field"><label [for]="id + '-group'">Take together</label><p-select [inputId]="id + '-group'" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(together)" [ngModel]="own.group" (ngModelChange)="set({ group: $event, by: $event ? own.by : [], quantile: $event === 'sum' ? own.quantile : null })" /></div>
          @if (own.group) { <div class="field"><label [for]="id + '-by'">For each</label><p-multiselect [inputId]="id + '-by'" size="small" fluid appendTo="body" placeholder="Everything in one line" [options]="labels()" [showHeader]="false" [ngModel]="own.by" (ngModelChange)="set({ by: $event ?? [] })" /></div> }
          @if (steps()) { <div class="field"><label [for]="id + '-quantile'">How long</label><p-select [inputId]="id + '-quantile'" size="small" fluid appendTo="body" [showClear]="true" placeholder="Count in steps" optionLabel="name" optionValue="id" [options]="quantiles()" [ngModel]="own.quantile" (ngModelChange)="set($event === null ? { quantile: null } : { quantile: $event, group: 'sum', look: own.look ?? 'rate' })" /></div> }
          <div class="field"><label [for]="id + '-times'">Times</label><p-inputnumber [inputId]="id + '-times'" size="small" fluid placeholder="1" [maxFractionDigits]="6" [ngModel]="own.times" (ngModelChange)="set({ times: $event ?? null })" /></div>
          <div class="field"><label [for]="id + '-top'">Only the highest</label><p-inputnumber [inputId]="id + '-top'" size="small" fluid placeholder="All of them" [min]="-20" [max]="20" [ngModel]="own.top" (ngModelChange)="set({ top: $event || null })" /></div>
        }
      </div>
      @if (own.metric) { <p class="muted small">{{ words() }}</p> }
    } @else { <p class="muted small">This query does more than the form can show. Change it as text.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.75rem; container-type: inline-size; }
    .fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 0.75rem; }
    @container (max-width: 26rem) { .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .wide { grid-column: 1 / -1; }
    .option { display: grid; }
    .matchers { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  `],
})
export class QueryBuilder {
  readonly text = input.required<string>();
  readonly variables = input<readonly string[]>([]);
  readonly textChange = output<string>();
  protected readonly id = `ox-monitoring-build-${++made}`;
  protected readonly metrics = METRICS.map(({ name, help }) => ({ name, help }));
  protected readonly together = TOGETHER;
  protected readonly build = computed(() => toBuild(this.text()));
  private readonly metric = computed(() => metricOf(this.build()?.metric ?? ''));
  protected readonly looks = computed(() => [...LOOKS[this.metric()?.kind ?? 'gauge']]);
  protected readonly labels = computed(() => (this.metric() ? labelNamesOf(this.metric()!).filter((own) => own !== 'le') : []));
  protected readonly known = computed<Known>(() => Object.fromEntries(this.labels().map((label) => [label, labelValuesOf(this.metric()!, label)])));
  protected readonly steps = computed(() => !!this.metric() && labelNamesOf(this.metric()!).includes('le'));
  /** The usual ones, and the one that is in the query already. */
  protected readonly windows = computed(() => { const own = this.build()?.window; return !own || WINDOWS.some(({ id }) => id === own) ? WINDOWS : [...WINDOWS, { id: own, name: own }]; });
  protected readonly quantiles = computed(() => { const own = this.build()?.quantile; return own == null || QUANTILES.some(({ id }) => id === own) ? QUANTILES : [...QUANTILES, { id: own, name: `${own * 100}% stay under` }]; });
  protected readonly words = computed(() => (this.build() && this.metric() ? inWords(this.build()!, this.metric()!.help) : ''));

  protected set(patch: Partial<Build>): void {
    this.textChange.emit(toText({ ...this.build()!, ...patch }));
  }
  protected begin(name: string): void {
    this.textChange.emit(toText(startWith(metricOf(name)!)));
  }
  protected addMatcher(): void {
    const own = this.build()!;
    this.set({ matchers: [...own.matchers, nextMatcher(own.matchers, this.known())] });
  }
  protected setMatcher(at: number, to: Matcher | null): void {
    this.set({ matchers: this.build()!.matchers.flatMap((own, one) => (one !== at ? [own] : to ? [to] : [])) });
  }
}
