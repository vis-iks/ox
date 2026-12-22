import { Component, signal } from '@angular/core';
import { OxActivityFeed, type OxActivityItem } from 'optimus-ext/activity-feed';
import { OxKpi, type OxKpiDelta } from 'optimus-ext/kpi';
import { type LogLevel, type LogViewerEntry, OxLogViewer } from 'optimus-ext/log-viewer';
import { OxStatusMatrix, type StatusMatrixCell, type StatusMatrixLegend, statusCellKey } from 'optimus-ext/status-matrix';
import { OxThresholdBars, type ThresholdBarItem } from 'optimus-ext/threshold-bars';
import { OxTimeRange, presetRange, type TimeRange } from 'optimus-ext/time-range';

const NOW = Date.parse('2026-12-12T12:00:00Z');
const MINUTE = 60_000;
const LOG_LEVELS: readonly LogLevel[] = ['info', 'info', 'debug', 'warn', 'info', 'error'];
const MESSAGES = ['Request accepted', 'Cache hit for session', 'Connection pool at 80%', 'Payment provider slow: timeout after 2s', 'Order stored', 'Payment declined: card expired'];

/**
 * An operations dashboard: the period, the numbers that matter, what is near its limit, where each
 * service stands, what people did and the logs. Replace the data with your own, and load it again
 * when `range` changes.
 */
@Component({
  selector: 'sc-operations-dashboard',
  imports: [OxTimeRange, OxKpi, OxThresholdBars, OxStatusMatrix, OxActivityFeed, OxLogViewer],
  template: `
    <header>
      <h2>Checkout</h2>
      <ox-time-range [value]="range()" (onChange)="range.set($event)" />
    </header>

    <div class="kpis">
      <ox-kpi label="Orders" value="1,284" [delta]="up" comparison="vs yesterday" [trend]="orders" />
      <ox-kpi label="p95 latency" value="182" unit="ms" [delta]="faster" target="150 ms" progress="82 %" />
      <ox-kpi label="Error rate" value="0.42" unit="%" [delta]="worse" [trend]="errors" />
    </div>

    <div class="columns">
      <section>
        <h3>Resources</h3>
        <ox-threshold-bars [items]="resources" />
      </section>
      <section>
        <h3>Deployments</h3>
        <ox-status-matrix [rows]="services" [columns]="stages" [cells]="cells" [legend]="legend" corner="Service" />
      </section>
      <section>
        <h3>Activity</h3>
        <ox-activity-feed [items]="activity" [now]="now" timeZone="Europe/Amsterdam" (onLink)="$event.originalEvent.preventDefault()" />
      </section>
    </div>

    <section>
      <h3>Logs</h3>
      <ox-log-viewer [entries]="logs" sortable filterable height="16rem" [(selectedId)]="selected" />
    </section>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 1.5rem; padding: 1.5rem; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
    h2, h3 { margin: 0; }
    h3 { margin-bottom: 0.5rem; }
    .kpis { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
    .columns { display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr)); }
    section { min-width: 0; }
  `,
})
export class OperationsDashboard {
  readonly range = signal<TimeRange>(presetRange('1h', 'Europe/Amsterdam'));
  readonly selected = signal<string | null>(null);
  readonly now = NOW;

  readonly up: OxKpiDelta = { text: '+8.1 %', direction: 'up', tone: 'good' };
  readonly faster: OxKpiDelta = { text: '-6 ms', direction: 'down', tone: 'good' };
  readonly worse: OxKpiDelta = { text: '+0.1 pt', direction: 'up', tone: 'bad' };
  readonly orders = [980, 1010, 1090, 1150, 1120, 1210, 1284];
  readonly errors = [0.31, 0.3, 0.29, 0.34, 0.32, 0.39, 0.42];

  readonly resources: readonly ThresholdBarItem[] = [
    { id: 'cpu', label: 'CPU', value: 3.1, max: 4, warn: 0.7, danger: 0.9, trend: [0.4, 0.6, 0.78, 0.77] },
    { id: 'memory', label: 'Memory', value: 6, max: 16, warn: 0.75, danger: 0.9, trend: [0.3, 0.35, 0.38, 0.375] },
    { id: 'disk', label: 'Disk', value: 470, max: 500, warn: 0.8, danger: 0.9, trend: [0.9, 0.92, 0.94] },
  ];

  readonly services = [{ id: 'api', label: 'Checkout API' }, { id: 'web', label: 'Storefront' }];
  readonly stages = [{ id: 'staging', label: 'Staging' }, { id: 'prod', label: 'Production' }];
  readonly legend: readonly StatusMatrixLegend[] = [
    { id: 'ok', label: 'Running', severity: 'success' },
    { id: 'back', label: 'Rolled back', severity: 'warn' },
  ];
  readonly cells = new Map<string, StatusMatrixCell>([
    [statusCellKey('api', 'staging'), { status: 'ok', text: 'v2.4.1' }],
    [statusCellKey('api', 'prod'), { status: 'ok', text: 'v2.4.1' }],
    [statusCellKey('web', 'staging'), { status: 'ok', text: 'v8.0.3' }],
    [statusCellKey('web', 'prod'), { status: 'back', text: 'v8.0.2', marked: true }],
  ]);

  readonly activity: readonly OxActivityItem[] = [
    { id: 'a', at: NOW - 12 * MINUTE, actor: { name: 'Ines Carvalho' }, action: 'opened', entity: { label: 'INC-1042', href: '#incidents/1042' }, detail: 'checkout-api p95 above 800 ms' },
    { id: 'b', at: NOW - 120 * MINUTE, actor: { name: 'Tom de Vries' }, action: 'closed', entity: { label: 'INC-1038' } },
  ];

  readonly logs: readonly LogViewerEntry[] = Array.from({ length: 200 }, (_, i) => ({
    id: `line-${i}`,
    time: new Date(NOW - (200 - i) * 730).toISOString(),
    level: LOG_LEVELS[i % LOG_LEVELS.length],
    message: MESSAGES[i % MESSAGES.length],
  }));
}
