import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { kpiTokens } from './kpi-tokens';

/** The CSS of `ox-kpi`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-kpi {
    display: flex;
    flex-direction: column;
    gap: dt('oxkpi.root.gap');
    min-width: 0;
    padding: dt('oxkpi.root.padding');
    border: 1px solid dt('oxkpi.root.border.color');
    border-radius: dt('oxkpi.root.border.radius');
    background: dt('oxkpi.root.background');
    color: dt('oxkpi.root.color');
  }
  .ox-kpi p { margin: 0; }
  .ox-kpi-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-width: 0;
  }
  .ox-kpi-label {
    min-width: 0;
    color: dt('oxkpi.label.color');
    font-size: dt('oxkpi.label.font.size');
  }
  .ox-kpi-value {
    display: flex;
    align-items: baseline;
    gap: 0.25rem;
  }
  .ox-kpi-number {
    font-size: dt('oxkpi.value.font.size');
    font-weight: dt('oxkpi.value.font.weight');
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }
  .ox-kpi-unit,
  .ox-kpi-muted {
    color: dt('oxkpi.muted.color');
    font-size: dt('oxkpi.muted.font.size');
  }
  .ox-kpi-delta-line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 0.375rem;
  }
  .ox-kpi-delta {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: dt('oxkpi.delta.font.size');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-kpi-delta .pi { font-size: 0.75rem; }
  .ox-kpi-delta-good { color: dt('oxkpi.good.color'); }
  .ox-kpi-delta-bad { color: dt('oxkpi.bad.color'); }
  .ox-kpi-delta-neutral { color: dt('oxkpi.delta.neutral.color'); }
  /* Two classes: the sparkline has a size of its own, and its style can load after this one. */
  .ox-kpi .ox-kpi-trend {
    width: 100%;
    height: dt('oxkpi.trend.height');
    margin-top: 0.125rem;
  }
  .ox-kpi-error {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    color: dt('oxkpi.bad.color');
    font-size: dt('oxkpi.muted.font.size');
  }
  .ox-kpi-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

const classes = {
  root: ({ instance }: { instance: { stale(): string | null } }) => ['ox-kpi p-component', { 'ox-kpi-stale': instance.stale() !== null }],
  head: 'ox-kpi-head',
  label: 'ox-kpi-label',
  stale: 'ox-kpi-stale-tag',
  value: 'ox-kpi-value',
  number: 'ox-kpi-number',
  unit: 'ox-kpi-unit',
  deltaLine: 'ox-kpi-delta-line',
  delta: ({ instance }: { instance: { delta(): { tone: string } | null } }) => ['ox-kpi-delta', `ox-kpi-delta-${instance.delta()?.tone ?? 'neutral'}`],
  muted: 'ox-kpi-muted',
  trend: 'ox-kpi-trend',
  target: 'ox-kpi-muted ox-kpi-target',
  reason: 'ox-kpi-muted ox-kpi-reason',
  error: 'ox-kpi-error',
  srOnly: 'ox-kpi-sr-only',
};

@Injectable()
export class KpiStyle extends OxStyle {
  override name = 'oxkpi';
  override tokens = kpiTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum KpiClasses {
  root = 'ox-kpi',
  head = 'ox-kpi-head',
  label = 'ox-kpi-label',
  value = 'ox-kpi-value',
  number = 'ox-kpi-number',
  unit = 'ox-kpi-unit',
  deltaLine = 'ox-kpi-delta-line',
  delta = 'ox-kpi-delta',
  trend = 'ox-kpi-trend',
  target = 'ox-kpi-target',
  reason = 'ox-kpi-reason',
  error = 'ox-kpi-error',
}
