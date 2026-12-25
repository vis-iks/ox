import { Component, computed, inject, input } from '@angular/core';
import { Clock } from './clock';
import type { Alert, AlertState, Span, Tone } from './model';
import { StateBars, type StateRow } from './state-bars';
import { STATES } from './watch';

const LOOKS: Readonly<Record<AlertState, Tone>> = { firing: 'bad', waiting: 'warn', fine: 'good', empty: 'none' };

/** How each line of a rule was over time: fine, about to, going off. */
@Component({
  selector: 'ox-monitoring-alert-states',
  imports: [StateBars],
  template: `<ox-monitoring-state-bars [rows]="rows()" [from]="span().from" [to]="span().to" [zone]="clock.zone()" />`,
  styles: `:host { display: block; min-width: 0; }`,
})
export class AlertStates {
  protected readonly clock = inject(Clock);
  readonly alerts = input.required<readonly Pick<Alert, 'id' | 'name' | 'stretches'>[]>();
  readonly span = input.required<Span>();
  protected readonly rows = computed<readonly StateRow[]>(() => this.alerts().map(({ id, name, stretches }) => ({ id, name: name || 'All', spans: stretches.map(({ state, from, to }) => ({ from, to, text: STATES[state].name, tone: LOOKS[state] })) })));
}
