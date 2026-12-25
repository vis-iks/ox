import { Component, computed, input } from '@angular/core';
import { drawnFrom, toneOf, wordFor } from './drawn';
import type { Answer, Options, Panel, Span } from './model';
import { type StateRow, type StateSpan, StateBars } from './state-bars';
import { format } from './units';

/** Values next to each other that mean the same become one stretch. */
function spansOf(times: readonly number[], values: readonly (number | null)[], until: number, options: Options): readonly StateSpan[] {
  const all: { from: number; to: number; text: string; tone: StateSpan['tone'] }[] = [];
  values.forEach((value, at) => {
    if (value === null) return;
    const word = wordFor(value, options);
    const text = word?.text ?? format(value, options.unit, options.decimals);
    const [from, to] = [times[at], times[at + 1] ?? until];
    const last = all.at(-1);
    if (last?.text === text && last.to === from) last.to = to;
    else all.push({ from, to, text, tone: word?.tone ?? toneOf(value, options) });
  });
  return all;
}

/** The state of things over time. */
@Component({
  selector: 'ox-monitoring-states',
  imports: [StateBars],
  template: `@if (rows().length) { <ox-monitoring-state-bars [rows]="rows()" [from]="span().from" [to]="span().to" [zone]="zone()" /> } @else { <p>No states in this time</p> }`,
  styles: `
    :host { display: block; height: 100%; overflow: auto; scrollbar-width: thin; }
    ox-monitoring-state-bars { height: 100%; }
    p { margin: 0; color: var(--p-text-muted-color); }
  `,
})
export class StatesPanel {
  readonly panel = input.required<Panel>();
  readonly answer = input.required<Answer>();
  readonly span = input.required<Span>();
  readonly zone = input.required<string>();
  protected readonly rows = computed<readonly StateRow[]>(() => drawnFrom(this.answer(), this.panel().options).map(({ id, name, values }) => ({ id, name, spans: spansOf(this.answer().times, values, this.span().to, this.panel().options) })));
}
