import { Component, computed, inject, input, output } from '@angular/core';
import { Alerts } from './alerts';
import { TimeChart } from './chart';
import { Clock } from './clock';
import { Current } from './current';
import { drawnFrom } from './drawn';
import { Legend } from './legend';
import { OPTIONS } from './make';
import type { Answer, Options, Rule, Span, Threshold } from './model';

/** What a rule looks at, with its limit as a line. In the editor you can drag that line. */
@Component({
  selector: 'ox-monitoring-rule-chart',
  imports: [Legend, TimeChart],
  template: `
    <ox-monitoring-chart [label]="rule().name || 'What the rule looks at'" [times]="answer().times" [from]="span().from" [to]="span().to" [lines]="lines()" [unit]="rule().unit" [limits]="limits()" limitStyle="area" [marks]="current.allMarks()" [zone]="clock.zone()" [movable]="movable()" (limited)="limited.emit($event)" />
    @if (lines().length > 1) { <ox-monitoring-legend [lines]="lines()" [options]="options()" /> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; height: 17rem; }
    ox-monitoring-chart { flex: 1; min-height: 0; }
    ox-monitoring-legend { flex: none; max-height: 30%; }
  `,
})
export class RuleChart {
  protected readonly alerts = inject(Alerts);
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  readonly rule = input.required<Rule>();
  readonly answer = input.required<Answer>();
  readonly span = input.required<Span>();
  readonly movable = input(false);
  readonly limited = output<number>();
  protected readonly options = computed<Options>(() => ({ ...OPTIONS, unit: this.rule().unit, legendShows: ['last', 'max'] }));
  protected readonly lines = computed(() => drawnFrom(this.answer(), this.options()));
  /** The band is where it goes wrong: above the limit, under it, or on both sides. */
  protected readonly limits = computed<readonly Threshold[]>(() => {
    const { condition, limit, upper } = this.rule();
    if (condition === 'above') return [{ from: limit, tone: 'bad' }];
    if (condition === 'below') return [{ from: limit, tone: 'none' }, { from: -1e12, tone: 'bad' }];
    return [{ from: limit, tone: 'none' }, { from: upper, tone: 'bad' }, { from: -1e12, tone: 'bad' }];
  });
}
