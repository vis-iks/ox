import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { unitOf } from './builder';
import { Clock } from './clock';
import { Current } from './current';
import { Explorer, type Pane } from './explorer';
import { LOOK } from './look';
import { panel, spot } from './make';
import type { Draw, Query } from './model';
import { Numbers } from './numbers';
import { PanelBody } from './panel-body';
import { QueryList } from './query-list';
import { TablePanel } from './panel-table';

/** Questions to the numbers, their chart, and how it is now in a table. */
@Component({
  selector: 'ox-monitoring-explore-metrics',
  imports: [FormsModule, PanelBody, QueryList, SelectButton, TablePanel, ToggleSwitch],
  template: `
    <ox-monitoring-query-list [queries]="pane().queries" [answer]="answer()" (queriesChange)="ask($event)" />
    <section class="box" aria-label="Chart">
      <header>
        <p-selectbutton size="small" ariaLabel="Drawn as" [options]="draws" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="draw()" (ngModelChange)="draw.set($event)" />
        <label><p-toggleswitch [ngModel]="stack()" (ngModelChange)="stack.set($event)" />On top of each other</label>
      </header>
      <div class="chart"><ox-monitoring-body [panel]="chart()" [span]="span()" [values]="none" [marks]="current.allMarks()" [zone]="clock.zone()" (zoomed)="explorer.zoom(pane().id, $event.from, $event.to)" /></div>
    </section>
    @if (answer().series.length) { <section class="box" aria-label="How it is now"><div class="table"><ox-monitoring-table [panel]="table()" [answer]="answer()" /></div></section> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    label { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; cursor: pointer; }
    .chart { height: 19rem; padding: 0.75rem; }
    .table { max-height: 22rem; padding: 0 0.75rem 0.5rem; overflow: auto; }
  `],
})
export class ExploreMetrics {
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  protected readonly explorer = inject(Explorer);
  private readonly numbers = inject(Numbers);
  readonly pane = input.required<Pane>();
  protected readonly none = {};
  protected readonly draws = [{ id: 'line', name: 'Line' }, { id: 'area', name: 'Area' }, { id: 'bars', name: 'Bars' }];
  protected readonly draw = signal<Draw>('line');
  protected readonly stack = signal(false);
  protected readonly span = computed(() => this.explorer.spanOf(this.pane()));
  protected readonly answer = computed(() => this.numbers.ask(this.pane().queries, this.span(), this.none));
  private readonly options = computed(() => ({ unit: unitOf(this.pane().queries[0]?.text ?? ''), draw: this.draw(), stack: this.stack() }));
  protected readonly chart = computed(() => panel('chart', 'lines', '', spot(0, 0, 1, 1), this.pane().queries, { options: this.options() }));
  protected readonly table = computed(() => ({ ...this.chart(), kind: 'table' as const }));

  protected ask(queries: readonly Query[]): void {
    const before = new Set(this.pane().queries.map(({ text }) => text));
    this.explorer.set(this.pane().id, { queries });
    const wrong = new Set(this.answer().troubles.map(({ query }) => query));
    for (const { id, text } of queries) if (!before.has(text) && !wrong.has(id)) this.explorer.remember('metrics', text);
  }
}
