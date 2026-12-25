import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { type LogViewerEntry, OxLogViewer } from 'optimus-ext/log-viewer';
import { TimeChart } from './chart';
import type { ChartLine } from './chart-frame';
import { Clock } from './clock';
import { hueColour } from './colours';
import { Current } from './current';
import { Explorer, type Pane } from './explorer';
import { parseLog } from './language';
import { LineDetails } from './line-details';
import { LEVELS } from './lines';
import { LogQueryEditor } from './log-query';
import { LOOK } from './look';
import type { LogLevel } from './model';
import { Numbers } from './numbers';
import { LOG_COLUMNS } from './panel-logs';
import { format } from './units';

const LOOKS: Readonly<Record<LogLevel, readonly [name: string, hue: string]>> = { error: ['Errors', 'red'], warn: ['Warnings', 'yellow'], info: ['Info', 'blue'], debug: ['Debug', 'gray'] };
const MOST = 500;

/** A question to the log: how many lines there are over time, and the lines themselves. */
@Component({
  selector: 'ox-monitoring-explore-logs',
  imports: [LineDetails, LogQueryEditor, OxLogViewer, TimeChart],
  template: `
    <ox-monitoring-log-query [text]="pane().log" [trouble]="found().trouble" (textChange)="ask($event)" />
    @if (!found().trouble) {
      <section class="box" aria-label="Lines over time">
        <div class="counts">@for (own of counts(); track own.level) { <span><i [style.background]="own.colour"></i>{{ own.name }} <strong class="number">{{ own.many }}</strong></span> }</div>
        <div class="chart"><ox-monitoring-chart label="Lines over time" unit="short" [times]="found().times" [from]="span().from" [to]="span().to" [lines]="bars()" [stack]="true" [marks]="current.allMarks()" [zone]="clock.zone()" (zoomed)="explorer.zoom(pane().id, $event.from, $event.to)" /></div>
      </section>
      <div class="stack tight">
        <ox-log-viewer height="min(32rem, 62vh)" ariaLabel="Lines of the log" [entries]="found().lines" [columns]="columns" [timeZone]="clock.zone()" [search]="search()" [(selectedId)]="picked" emptyText="No lines in this time. Look at more time, or ask for less." />
        @if (line(); as own) { <ox-monitoring-line class="box" [line]="own" [zone]="clock.zone()" (closed)="picked.set(null)" (trace)="open($event)" /> }
      </div>
      @if (found().lines.length === most) { <p class="muted small">These are the newest {{ most }}. Drag over the chart for the lines of a shorter time.</p> }
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .counts { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; padding: 0.625rem 0.75rem 0; font-size: 0.875rem; }
    .counts span { display: inline-flex; align-items: center; gap: 0.375rem; }
    .counts i { width: 0.75rem; height: 0.75rem; border-radius: 2px; }
    .counts strong { font-weight: 600; }
    .chart { display: flex; height: 8.5rem; padding: 0.25rem 0.75rem 0.5rem; }
    .chart ox-monitoring-chart { flex: 1; min-width: 0; }
  `],
})
export class ExploreLogs {
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  protected readonly explorer = inject(Explorer);
  private readonly numbers = inject(Numbers);
  readonly pane = input.required<Pane>();
  protected readonly columns = LOG_COLUMNS;
  protected readonly most = MOST;
  protected readonly span = computed(() => this.explorer.spanOf(this.pane()));
  protected readonly found = computed(() => this.numbers.lines(this.pane().log, this.span(), {}, 'logs', { most: MOST, counted: true }));
  protected readonly bars = computed<readonly ChartLine[]>(() => LEVELS.map((level) => ({ id: level, name: LOOKS[level][0], colour: hueColour(LOOKS[level][1]), values: this.found().counts?.[level] ?? [], draw: 'bars' as const })).filter(({ values }) => values.some((own) => own > 0)));
  protected readonly counts = computed(() => this.bars().map(({ id, name, colour, values }) => ({ level: id, name, colour, many: format(values.reduce<number>((sum, own) => sum + (own ?? 0), 0), 'short') })));
  /** The first word that is asked for stands out in the lines. */
  protected readonly search = computed(() => (this.found().trouble ? '' : (parseLog(this.pane().log).words.find(({ has }) => has)?.text ?? '')));
  protected readonly picked = linkedSignal<readonly LogViewerEntry[], string | null>({ source: () => this.found().lines, computation: (lines, before) => (lines.some(({ id }) => id === before?.value) ? before!.value : null) });
  protected readonly line = computed(() => this.found().lines.find(({ id }) => id === this.picked()));

  protected ask(log: string): void {
    this.explorer.set(this.pane().id, { log });
    if (!this.found().trouble) this.explorer.remember('logs', log);
  }
  protected open(trace: string): void {
    this.explorer.beside(this.pane().id, { kind: 'traces', trace });
  }
}
