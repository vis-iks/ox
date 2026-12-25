import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { TableModule } from '@openng/optimus-ui/table';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Clock } from './clock';
import { Explorer, type Pane } from './explorer';
import { LOOK } from './look';
import { SERVICES } from './story';
import { TraceView } from './trace-view';
import { type TraceSearch, traceOf, tracesOf } from './traces';
import { format } from './units';
import { listed, moment } from './words';

const MOST = 40;

/** Requests: those that fit what you ask for, or one of them from begin to end. */
@Component({
  selector: 'ox-monitoring-explore-traces',
  imports: [FormsModule, InputNumber, OxEmptyState, Select, TableModule, ToggleSwitch, TraceView],
  template: `
    @let ask = pane().search;
    @if (pane().trace) {
      @if (open(); as trace) { <ox-monitoring-trace [trace]="trace" [pane]="pane().id" (closed)="show(null)" /> }
      @else { <ox-empty-state kind="no-results" title="This request is not there" text="Requests are kept for a week." actionLabel="All requests" (onAction)="show(null)" /> }
    } @else {
      <div class="ask">
        <div class="field"><label [for]="pane().id + '-service'">Service</label><p-select [inputId]="pane().id + '-service'" size="small" appendTo="body" [showClear]="true" placeholder="All of them" [options]="services" [ngModel]="ask.service" (ngModelChange)="set({ service: $event ?? null })" /></div>
        <div class="field"><label [for]="pane().id + '-slower'">Took at least</label><p-inputnumber [inputId]="pane().id + '-slower'" size="small" fluid suffix=" ms" [min]="0" [step]="100" [showButtons]="true" [ngModel]="ask.slower" (ngModelChange)="set({ slower: $event ?? 0 })" /></div>
        <label class="only"><p-toggleswitch [ngModel]="ask.failed" (ngModelChange)="set({ failed: $event })" />Only what failed</label>
      </div>
      <section class="box" aria-label="Requests">
        <p-table size="small" [value]="$any(rows())" [scrollable]="true" scrollHeight="min(38rem, 70vh)">
          <ng-template pTemplate="header"><tr><th scope="col">Request</th><th scope="col" class="when">Time</th><th scope="col" class="took">Took</th></tr></ng-template>
          <ng-template pTemplate="body" let-row>
            <tr (click)="show(row.id)">
              <td><button type="button" class="link" (click)="$event.stopPropagation(); show(row.id)">@if (row.failed) { <i class="pi pi-times-circle bad" role="img" aria-label="Failed"></i> }{{ row.name }}</button><span class="muted small">{{ row.steps }} steps, through {{ row.through }}</span></td>
              <td class="when number">{{ row.time }}</td>
              <td class="took number"><span>{{ row.took }}</span><i class="bar" [class.failed]="row.failed" [style.width.%]="row.share"></i></td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage"><tr><td colspan="3"><ox-empty-state kind="no-results" [compact]="true" title="No request like that in this time" /></td></tr></ng-template>
        </p-table>
      </section>
      @if (rows().length === most) { <p class="muted small">These are the newest {{ most }}.</p> }
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .ask { display: flex; flex-wrap: wrap; align-items: start; gap: 0.75rem 1rem; }
    .ask p-select { width: 11rem; }
    .ask .field:nth-child(2) { width: 9rem; }
    .only { display: inline-flex; align-self: end; align-items: center; gap: 0.5rem; min-height: 2.125rem; font-size: 0.875rem; cursor: pointer; }
    tr { cursor: pointer; }
    tbody tr:hover, tr:hover td { background: var(--p-content-hover-background); }
    td:first-child { display: grid; }
    .link { font-weight: 500; }
    .link i { margin-inline-end: 0.375rem; font-size: 0.875rem; }
    .when { width: 11rem; white-space: nowrap; }
    .took { width: 9rem; white-space: nowrap; }
    .bar { display: block; min-width: 2px; height: 0.25rem; margin-top: 0.25rem; border-radius: 1rem; background: light-dark(var(--p-blue-500), var(--p-blue-400)); }
    .bar.failed { background: light-dark(var(--p-red-500), var(--p-red-400)); }
    @container (max-width: 30rem) { .when { width: 5rem; white-space: normal; } .took { width: 5rem; } }
  `],
})
export class ExploreTraces {
  private readonly clock = inject(Clock);
  private readonly explorer = inject(Explorer);
  readonly pane = input.required<Pane>();
  protected readonly services = SERVICES.filter((own) => own !== 'queue');
  protected readonly most = MOST;
  protected readonly open = computed(() => (this.pane().trace ? traceOf(this.pane().trace!) : null));
  private readonly found = computed(() => { const { from, to } = this.explorer.spanOf(this.pane()); return this.pane().trace ? [] : tracesOf(this.pane().search, from, to, MOST); });
  protected readonly rows = computed(() => {
    const longest = Math.max(...this.found().map(({ duration }) => duration));
    return this.found().map(({ id, at, name, duration, failed, spans }) => ({ id, name, failed, through: listed([...new Set(spans.map(({ group }) => group))]), steps: spans.length, time: moment(at, this.clock.zone()), took: format(duration / 1000, 'seconds'), share: (duration / longest) * 100 }));
  });

  protected set(patch: Partial<TraceSearch>): void {
    this.explorer.set(this.pane().id, { search: { ...this.pane().search, ...patch } });
  }
  protected show(trace: string | null): void {
    this.explorer.set(this.pane().id, { trace });
  }
}
