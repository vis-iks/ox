import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { thresholdBarsTokens } from './threshold-bars-tokens';

/** The CSS of `ox-threshold-bars`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-threshold-bars {
    display: grid;
    grid-template-columns: auto minmax(3rem, 1fr) auto auto;
    align-items: center;
    gap: dt('oxthresholdbars.root.gap');
    font-size: dt('oxthresholdbars.root.font.size');
    font-variant-numeric: tabular-nums;
  }
  .ox-threshold-bars-no-trend { grid-template-columns: auto minmax(3rem, 1fr) auto; }
  .ox-threshold-bars-row { display: contents; }
  .ox-threshold-bars-label {
    color: dt('oxthresholdbars.label.color');
    white-space: nowrap;
  }
  .ox-threshold-bars-track {
    position: relative;
    height: dt('oxthresholdbars.track.height');
    border-radius: dt('oxthresholdbars.track.border.radius');
    background: dt('oxthresholdbars.track.background');
  }
  .ox-threshold-bars-fill {
    position: absolute;
    inset: 0 auto 0 0;
    max-width: 100%;
    border-radius: dt('oxthresholdbars.track.border.radius');
    background: dt('oxthresholdbars.fill.color');
  }
  .ox-threshold-bars-row-warn .ox-threshold-bars-fill { background: dt('oxthresholdbars.warn.fill.color'); }
  .ox-threshold-bars-row-danger .ox-threshold-bars-fill { background: dt('oxthresholdbars.danger.fill.color'); }
  .ox-threshold-bars-tick {
    position: absolute;
    top: -2px;
    bottom: -2px;
    width: 1px;
    background: dt('oxthresholdbars.tick.color');
  }
  .ox-threshold-bars-tick-danger { background: dt('oxthresholdbars.tick.danger.color'); }
  .ox-threshold-bars-value {
    display: inline-flex;
    align-items: baseline;
    justify-content: flex-end;
    gap: 0.375rem;
    color: dt('oxthresholdbars.value.color');
    white-space: nowrap;
  }
  .ox-threshold-bars-icon {
    align-self: center;
    font-size: 0.75rem;
  }
  .ox-threshold-bars-row-warn .ox-threshold-bars-icon { color: dt('oxthresholdbars.warn.color'); }
  .ox-threshold-bars-row-danger .ox-threshold-bars-icon { color: dt('oxthresholdbars.danger.color'); }
  .ox-threshold-bars-level { font-size: dt('oxthresholdbars.level.font.size'); }
  .ox-threshold-bars-amount {
    color: dt('oxthresholdbars.amount.color');
    font-size: dt('oxthresholdbars.amount.font.size');
  }
  .ox-threshold-bars-trend {
    display: inline-block;
    width: dt('oxthresholdbars.trend.width');
    height: dt('oxthresholdbars.trend.height');
  }
  .ox-threshold-bars-trend ox-sparkline {
    width: 100%;
    height: 100%;
  }
`;

const classes = {
  root: ({ instance }: { instance: { showTrend(): boolean } }) => ['ox-threshold-bars p-component', { 'ox-threshold-bars-no-trend': !instance.showTrend() }],
  row: ({ level }: { level?: string }) => ['ox-threshold-bars-row', { [`ox-threshold-bars-row-${level}`]: !!level && level !== 'normal' }],
  label: 'ox-threshold-bars-label',
  track: 'ox-threshold-bars-track',
  fill: 'ox-threshold-bars-fill',
  tick: ({ danger }: { danger?: boolean }) => ['ox-threshold-bars-tick', { 'ox-threshold-bars-tick-danger': danger }],
  value: 'ox-threshold-bars-value',
  icon: 'ox-threshold-bars-icon',
  level: 'ox-threshold-bars-level',
  percent: 'ox-threshold-bars-percent',
  amount: 'ox-threshold-bars-amount',
  trend: 'ox-threshold-bars-trend',
};

@Injectable()
export class ThresholdBarsStyle extends OxStyle {
  override name = 'oxthresholdbars';
  override tokens = thresholdBarsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ThresholdBarsClasses {
  root = 'ox-threshold-bars',
  row = 'ox-threshold-bars-row',
  label = 'ox-threshold-bars-label',
  track = 'ox-threshold-bars-track',
  fill = 'ox-threshold-bars-fill',
  tick = 'ox-threshold-bars-tick',
  value = 'ox-threshold-bars-value',
  icon = 'ox-threshold-bars-icon',
  level = 'ox-threshold-bars-level',
  percent = 'ox-threshold-bars-percent',
  amount = 'ox-threshold-bars-amount',
  trend = 'ox-threshold-bars-trend',
}
