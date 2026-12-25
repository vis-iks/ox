import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxTimeRange } from 'optimus-ext/time-range';
import { AskedList } from './asked-list';
import { Clock } from './clock';
import { ExploreLogs } from './explore-logs';
import { ExploreMetrics } from './explore-metrics';
import { ExploreTraces } from './explore-traces';
import { Explorer, type Pane } from './explorer';
import { TimeTools } from './time-tools';

/** One side: numbers, the log, or requests, with what you can do with it. */
@Component({
  selector: 'ox-monitoring-pane',
  imports: [AskedList, Button, ExploreLogs, ExploreMetrics, ExploreTraces, FormsModule, OxTimeRange, SelectButton, TimeTools],
  template: `
    @let own = pane();
    <header>
      <p-selectbutton size="small" ariaLabel="What to look at" [options]="kinds" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="own.kind" (ngModelChange)="explorer.set(own.id, { kind: $event })" />
      <span class="grow"></span>
      @if (own.range; as range) { <ox-time-range [value]="range" [now]="clock.now()" locale="en-GB" [showZone]="clock.zone() === 'UTC'" (onChange)="explorer.setRange(own.id, $event)" /> }
      @if (!two()) { <ox-monitoring-time /> }
      @if (own.kind !== 'traces') {
        <ox-monitoring-asked [pane]="own" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-th-large" ariaLabel="Add to a dashboard" title="Add to a dashboard" (onClick)="explorer.keeping.set(own)" />
      }
      @if (two()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Close this side'" title="Close this side" (onClick)="explorer.close(own.id)" /> }
      @else { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pause" ariaLabel="A second side next to it" title="A second side next to it" (onClick)="explorer.split()" /> }
    </header>
    @switch (own.kind) {
      @case ('metrics') { <ox-monitoring-explore-metrics [pane]="own" /> }
      @case ('logs') { <ox-monitoring-explore-logs [pane]="own" /> }
      @case ('traces') { <ox-monitoring-explore-traces [pane]="own" /> }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; min-width: 0; width: 100%; box-sizing: border-box; container-type: inline-size; }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; min-height: 3.25rem; }
    .grow { flex: 1; }
  `,
})
export class ExplorePane {
  protected readonly clock = inject(Clock);
  protected readonly explorer = inject(Explorer);
  readonly pane = input.required<Pane>();
  protected readonly two = computed(() => this.explorer.panes().length > 1);
  protected readonly kinds = [{ id: 'metrics', name: 'Numbers' }, { id: 'logs', name: 'Log' }, { id: 'traces', name: 'Requests' }];
}
