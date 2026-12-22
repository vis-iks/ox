import { Component } from '@angular/core';
import { OxKpi, type OxKpiDelta } from 'optimus-ext/kpi';

const DELTA: OxKpiDelta = { text: '+4.2 %', direction: 'up', tone: 'good' };

/**
 * Basic
 * One number with its unit and how it changed; the tone, not the direction, sets the colour.
 */
@Component({
  selector: 'ox-demo-kpi-basic',
  imports: [OxKpi],
  template: `<ox-kpi label="Revenue" value="€1.24M" [delta]="delta" comparison="vs last month" />`,
})
export class KpiBasicDemo {
  readonly delta = DELTA;
}

/**
 * Trend and target
 * A sparkline under the value, and a target line with how much of it is reached.
 */
@Component({
  selector: 'ox-demo-kpi-trend',
  imports: [OxKpi],
  template: `<ox-kpi label="p95 latency" value="182" unit="ms" [delta]="delta" [trend]="trend" target="150 ms" progress="82 %" />`,
})
export class KpiTrendDemo {
  readonly delta: OxKpiDelta = { text: '-6 ms', direction: 'down', tone: 'good' };
  readonly trend = [210, 205, 220, 198, 190, 186, 182];
}

/**
 * States
 * `loading` shows a skeleton, `stale` marks a number that may be old, `error` replaces the value with a message.
 */
@Component({
  selector: 'ox-demo-kpi-states',
  imports: [OxKpi],
  template: `
    <ox-kpi label="Open orders" loading />
    <ox-kpi label="Open orders" value="318" stale="Last synced 2 hours ago" noPrevious />
    <ox-kpi label="Open orders" error="Could not load" />
  `,
})
export class KpiStatesDemo {}
