import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { type LogViewerColumn, type LogViewerEntry, OxLogViewer } from 'optimus-ext/log-viewer';
import { Explorer } from './explorer';
import { LineDetails } from './line-details';
import type { Line } from './model';

export const LOG_COLUMNS: readonly LogViewerColumn[] = [
  { id: 'service', label: 'Service', value: (own: LogViewerEntry) => (own as unknown as Line).service, width: '5.5rem', minWidth: 460, accent: true },
  { id: 'machine', label: 'Machine', value: (own: LogViewerEntry) => (own as unknown as Line).machine, width: '5rem', minWidth: 760 },
];

/** Lines of the log, newest at the bottom. Press one for all there is about it. */
@Component({
  selector: 'ox-monitoring-logs',
  imports: [LineDetails, OxLogViewer],
  template: `
    <div class="lines"><ox-log-viewer height="calc(100cqh + 1px)" [ariaLabel]="label()" [entries]="lines()" [columns]="columns" [timeZone]="zone()" [showToolbar]="false" [showHeadings]="false" [search]="search()" [(selectedId)]="picked" emptyText="No lines in this time" /></div>
    @if (line(); as own) { <ox-monitoring-line [line]="own" [zone]="zone()" (closed)="picked.set(null)" (trace)="explorer.showTrace($event)" /> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; margin: 0 -0.75rem -0.5rem; --p-content-border-radius: 0; }
    .lines { container-type: size; flex: 1; min-height: 0; overflow: hidden; }
    /* The panel has a border already. */
    ox-log-viewer { display: block; margin: 0 -1px; }
    ox-monitoring-line { flex: none; }
  `,
})
export class LogsPanel {
  protected readonly explorer = inject(Explorer);
  readonly label = input.required<string>();
  readonly lines = input.required<readonly Line[]>();
  readonly zone = input.required<string>();
  readonly search = input('');
  protected readonly columns = LOG_COLUMNS;
  protected readonly picked = linkedSignal<readonly Line[], string | null>({ source: this.lines, computation: (lines, before) => (lines.some(({ id }) => id === before?.value) ? before!.value : null) });
  protected readonly line = computed(() => this.lines().find(({ id }) => id === this.picked()));
}
