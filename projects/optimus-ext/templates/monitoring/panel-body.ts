import { Component, computed, inject, input, output } from '@angular/core';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { AlertList } from './alert-list';
import { Alerts } from './alerts';
import type { Answer, Mark, Panel, Span, Trouble } from './model';
import { Numbers } from './numbers';
import { BarsPanel } from './panel-bars';
import { GaugePanel } from './panel-gauge';
import { LinesPanel } from './panel-lines';
import { LogsPanel } from './panel-logs';
import { NumberPanel } from './panel-number';
import { StatesPanel } from './panel-states';
import { TablePanel } from './panel-table';
import type { Values } from './reckon';
import { titled } from './variables';

const NONE: Answer = { times: [], series: [], troubles: [] };

/** What is in a panel: asks for its numbers, and draws them the way it says. Also in the editor and beside it. */
@Component({
  selector: 'ox-monitoring-body',
  imports: [AlertList, BarsPanel, GaugePanel, LinesPanel, LogsPanel, NumberPanel, OxRichTextView, StatesPanel, TablePanel],
  template: `
    @let own = named();
    @if (trouble(); as wrong) {
      <div class="trouble" role="status"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i><div><strong>{{ wrong.text }}</strong>@if (wrong.hint) { <span>{{ wrong.hint }}</span> }</div></div>
    }
    @if (!trouble() || answer().series.length) {
      <div class="view">
        @switch (own.kind) {
          @case ('number') { <ox-monitoring-number [panel]="own" [answer]="answer()" [span]="span()" [values]="values()" /> }
          @case ('gauge') { <ox-monitoring-gauge [panel]="own" [answer]="answer()" /> }
          @case ('bars') { <ox-monitoring-bars [panel]="own" [answer]="answer()" /> }
          @case ('table') { <ox-monitoring-table [panel]="own" [answer]="answer()" /> }
          @case ('states') { <ox-monitoring-states [panel]="own" [answer]="answer()" [span]="span()" [zone]="zone()" /> }
          @case ('logs') { <ox-monitoring-logs [label]="own.title || 'Log'" [lines]="lines().lines" [zone]="zone()" /> }
          @case ('text') { <ox-rich-text-view class="scroll" [html]="own.html" /> }
          @case ('alerts') { <ox-monitoring-alert-list class="scroll" [list]="alerts.open()" /> }
          @default { <ox-monitoring-lines [panel]="own" [answer]="answer()" [span]="span()" [marks]="marks()" [zone]="zone()" (zoomed)="zoomed.emit($event)" /> }
        }
      </div>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-width: 0; min-height: 0; height: 100%; }
    .view { flex: 1; min-height: 0; min-width: 0; }
    .scroll { display: block; height: 100%; overflow: auto; scrollbar-width: thin; }
    ox-rich-text-view { font-size: 0.875rem; }
    .trouble { display: flex; gap: 0.5rem; padding: 0.25rem 0; overflow: auto; font-size: 0.875rem; }
    .trouble i { margin-top: 0.1875rem; color: light-dark(var(--p-amber-600), var(--p-amber-400)); }
    .trouble div { display: grid; align-content: start; overflow-wrap: anywhere; }
    .trouble strong { font-weight: 500; }
    .trouble span { color: var(--p-text-muted-color); }
  `,
})
export class PanelBody {
  private readonly numbers = inject(Numbers);
  protected readonly alerts = inject(Alerts);
  readonly panel = input.required<Panel>();
  readonly span = input.required<Span>();
  readonly values = input.required<Values>();
  readonly marks = input<readonly Mark[]>([]);
  readonly zone = input.required<string>();
  readonly zoomed = output<{ readonly from: number; readonly to: number }>();
  /** With its variables filled in, for whatever says its name. */
  protected readonly named = computed<Panel>(() => ({ ...this.panel(), title: titled(this.panel().title, this.values()) }));
  readonly answer = computed<Answer>(() => {
    const { kind, queries, source } = this.panel();
    return kind === 'logs' || kind === 'text' || kind === 'alerts' ? NONE : this.numbers.ask(queries, this.span(), this.values(), source);
  });
  protected readonly lines = computed(() => this.numbers.lines(this.panel().kind === 'logs' ? (this.panel().queries[0]?.text ?? '') : '', this.span(), this.values(), this.panel().source));
  readonly trouble = computed<Trouble | null>(() => {
    const { kind, queries } = this.panel();
    if (kind === 'text' || kind === 'alerts') return null;
    if (!queries.length) return { text: 'There is no query yet', from: 0, to: 0 };
    return (kind === 'logs' ? this.lines().trouble : this.answer().troubles[0]) ?? null;
  });
}
