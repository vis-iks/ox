import { Component, computed, input, output, signal } from '@angular/core';
import { TimeChart } from './chart';
import { heatOf } from './chart-frame';
import { drawnFrom } from './drawn';
import { Legend } from './legend';
import type { Answer, Mark, Panel, Span } from './model';

/** Numbers over time with their legend; or, for a heat map, how many there are in each step. */
@Component({
  selector: 'ox-monitoring-lines',
  imports: [Legend, TimeChart],
  template: `
    @let own = panel().options;
    <div class="whole" [class.table]="own.legend === 'table'">
      <ox-monitoring-chart class="chart" [label]="panel().title || 'Chart'" [times]="answer().times" [from]="span().from" [to]="span().to" [lines]="shown()" [heat]="heat()" [stack]="own.stack" [min]="own.min" [max]="own.max" [unit]="own.unit" [decimals]="own.decimals" [limits]="own.thresholds" [limitStyle]="own.limits" [marks]="marks()" [zone]="zone()" [service]="service()" (zoomed)="zoomed.emit($event)" />
      @if (!heat() && own.legend !== 'off' && lines().length && (lines().length > 1 || own.legendShows.length)) { <ox-monitoring-legend [lines]="lines()" [options]="own" [hidden]="hidden()" (hiddenChange)="hidden.set($event)" /> }
    </div>
  `,
  styles: `
    :host { container-type: size; display: block; height: 100%; min-height: 0; }
    .whole { display: flex; flex-direction: column; gap: 0.25rem; height: 100%; }
    .chart { flex: 1; }
    ox-monitoring-legend { flex: none; max-height: 35%; }
    .table ox-monitoring-legend { max-height: 45%; }
    @container (min-width: 40rem) { .whole.table { flex-direction: row; gap: 1rem; } .table ox-monitoring-legend { align-self: center; flex: 0 0 19rem; max-height: 100%; } }
    @container (max-height: 7rem) { ox-monitoring-legend { display: none; } }
  `,
})
export class LinesPanel {
  readonly panel = input.required<Panel>();
  readonly answer = input.required<Answer>();
  readonly span = input.required<Span>();
  readonly marks = input<readonly Mark[]>([]);
  readonly zone = input.required<string>();
  readonly zoomed = output<{ readonly from: number; readonly to: number }>();
  protected readonly hidden = signal<ReadonlySet<string>>(new Set());
  protected readonly lines = computed(() => drawnFrom(this.answer(), this.panel().options));
  protected readonly shown = computed(() => (this.heat() ? [] : this.lines().filter(({ id }) => !this.hidden().has(id))));
  protected readonly heat = computed(() => (this.panel().kind === 'heat' ? heatOf(this.answer().series) : null));
  /** All lines are about one service, or none is. */
  protected readonly service = computed(() => {
    const all = new Set(this.answer().series.map(({ labels }) => labels['service']));
    return (all.size === 1 ? [...all][0] : /service="(\w+)"/.exec(this.panel().queries.map(({ text }) => text).join(' '))?.[1]) ?? null;
  });
}
