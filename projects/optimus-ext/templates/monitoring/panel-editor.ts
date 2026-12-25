import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { BoardTools } from './board-tools';
import { Clock } from './clock';
import { Current } from './current';
import { Desk } from './desk';
import { spread } from './grid';
import { LogQueryEditor } from './log-query';
import { LOOK } from './look';
import { query } from './make';
import type { Answer, Panel, PanelKind, Query, SourceKind } from './model';
import { MomentsTable } from './moments-table';
import { Numbers } from './numbers';
import { PanelActions } from './panel-actions';
import { PanelBody } from './panel-body';
import { PanelOptions } from './panel-options';
import { QueryList } from './query-list';
import { Sources } from './sources';
import { TextField } from './text-field';

/** What a panel asks: numbers, the log, or nothing. */
const asksOf = (kind: PanelKind): SourceKind | null => (kind === 'logs' ? 'logs' : kind === 'text' || kind === 'alerts' ? null : 'metrics');

/** Where you change one panel: how it looks now at the top, its queries under it, its options beside it. */
@Component({
  selector: 'ox-monitoring-panel-editor',
  imports: [BoardTools, FormsModule, LogQueryEditor, MomentsTable, PanelBody, PanelOptions, QueryList, Select, SelectButton, TextField],
  template: `
    <ox-monitoring-board-tools class="tools" />
    @if (shown(); as own) {
      @let panel = own.panel;
      <div class="work">
        <div class="stack main">
          <section class="box preview" aria-label="How it looks">
            <header>
              <h2 class="sub grow cut">{{ title() }}</h2>
              @if (asks() === 'metrics') { <p-selectbutton size="small" ariaLabel="Show it as" [options]="views" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" /> }
            </header>
            <div class="body">
              @if (view() === 'numbers' && asks() === 'metrics') { <ox-monitoring-moments height="flex" [answer]="answer()" [options]="panel.options" [zone]="clock.zone()" /> }
              @else { <ox-monitoring-body [panel]="panel" [span]="clock.span()" [values]="values()" [marks]="current.marks()" [zone]="clock.zone()" (zoomed)="clock.zoom($event.from, $event.to)" /> }
            </div>
          </section>
          @if (panel.kind === 'text') { <ox-monitoring-text-field [html]="panel.html" (htmlChange)="set({ html: $event })" /> }
          @if (asks(); as kind) {
            <section class="stack tight" aria-labelledby="monitoring-queries">
              <div class="line"><h2 class="sub grow" id="monitoring-queries">{{ kind === 'logs' ? 'Query' : 'Queries' }}</h2>
                @if (sources().length > 1) { <label class="small muted" for="monitoring-panel-source">From</label><p-select inputId="monitoring-panel-source" size="small" appendTo="body" optionLabel="name" optionValue="id" [options]="sources()" [ngModel]="panel.source" (ngModelChange)="set({ source: $event })" /> }
              </div>
              @if (kind === 'logs') { <ox-monitoring-log-query [text]="panel.queries[0]?.text ?? ''" [variables]="variables()" [trouble]="lines().trouble" (textChange)="ask($event)" /> }
              @else { <ox-monitoring-query-list [queries]="panel.queries" [variables]="variables()" [answer]="answer()" (queriesChange)="set({ queries: $event })" /> }
            </section>
          }
        </div>
        <aside class="box" aria-label="Options"><ox-monitoring-panel-options [panel]="panel" [names]="names()" (panelChange)="current.setPanel($event)" (kindChange)="become($event)" /></aside>
      </div>
    } @else { <p class="muted">This panel is not there any more.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .tools { position: sticky; top: 0; z-index: 6; margin: 0 -1rem; padding: 0.5rem 1rem; background: var(--p-content-background); }
    .work { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; align-items: start; gap: 1rem; }
    .preview { display: flex; flex-direction: column; height: clamp(16rem, 46vh, 28rem); }
    .body { flex: 1; min-height: 0; padding: 0.75rem 1rem; }
    .body ox-monitoring-moments { height: 100%; }
    @container (max-width: 52rem) { .work { grid-template-columns: minmax(0, 1fr); } .preview { height: clamp(14rem, 40vh, 22rem); } }
  `],
})
export class PanelEditor {
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  private readonly actions = inject(PanelActions);
  private readonly desk = inject(Desk);
  private readonly numbers = inject(Numbers);
  private readonly allSources = inject(Sources);
  protected readonly views = [{ id: 'panel', name: 'Panel' }, { id: 'numbers', name: 'Numbers' }];
  protected readonly view = signal<'panel' | 'numbers'>('panel');
  /** The panel; of one that repeats, the first. */
  protected readonly shown = computed(() => this.current.board()?.sections.flatMap(({ panels }) => spread(panels, this.current.values())).find(({ panel }) => panel.id === this.desk.place().panel));
  protected readonly values = computed(() => this.actions.valuesFor(this.shown()!));
  protected readonly title = computed(() => this.actions.titleOf(this.shown()!));
  protected readonly variables = computed(() => this.current.board()!.variables.map(({ name }) => name));
  protected readonly asks = computed(() => (this.shown() ? asksOf(this.shown()!.panel.kind) : null));
  protected readonly sources = computed(() => this.allSources.all().filter(({ kind }) => kind === this.asks()));
  protected readonly answer = computed<Answer>(() => (this.asks() === 'metrics' ? this.numbers.ask(this.shown()!.panel.queries, this.clock.span(), this.values(), this.shown()!.panel.source) : { times: [], series: [], troubles: [] }));
  protected readonly lines = computed(() => this.numbers.lines(this.asks() === 'logs' ? (this.shown()!.panel.queries[0]?.text ?? '') : '', this.clock.span(), this.values(), this.shown()!.panel.source));
  protected readonly names = computed(() => this.answer().series.map(({ name }) => name));
  /** The queries of the kinds it was before, for when you come back to them. */
  private readonly before = new Map<SourceKind | null, Pick<Panel, 'queries' | 'source'>>();

  protected set(patch: Partial<Panel>): void {
    this.current.setPanel({ ...this.shown()!.panel, ...patch });
  }
  protected ask(text: string): void {
    this.set({ queries: [query(text)] });
  }
  protected become(kind: PanelKind): void {
    const { queries, source } = this.shown()!.panel;
    const [from, to] = [this.asks(), asksOf(kind)];
    if (from === to) return this.set({ kind });
    this.before.set(from, { queries, source });
    this.set({ kind, ...(this.before.get(to) ?? { queries: this.first(to), source: this.allSources.all().find((own) => own.kind === to && own.main)?.id ?? to ?? '' }) });
  }
  private first(kind: SourceKind | null): readonly Query[] {
    return kind === null ? [] : [kind === 'logs' ? query('{level=~"warn|error"}') : query('sum by (service) (rate(http_requests_total[$__interval]))', '{{service}}')];
  }
}
