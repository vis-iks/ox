import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { spanWaterfallTokens } from './span-waterfall-tokens';

/** The CSS of `ox-span-waterfall`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-span-waterfall { display: flex; flex-direction: column; min-width: 0; min-height: 0; container-type: inline-size; }
  .ox-span-waterfall-state { display: block; padding: 0.75rem; }
  .ox-span-waterfall-summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
    margin: 0;
    padding: dt('oxspanwaterfall.summary.paddingY') dt('oxspanwaterfall.summary.paddingX');
    border-bottom: 1px solid dt('oxspanwaterfall.borderColor');
    color: dt('oxspanwaterfall.summary.color');
    font-size: dt('oxspanwaterfall.summary.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-span-waterfall-total { color: dt('oxspanwaterfall.summary.totalColor'); font-weight: 700; }
  .ox-span-waterfall-errors { display: inline-flex; align-items: center; gap: 0.25rem; color: dt('oxspanwaterfall.error.color'); }
  .ox-span-waterfall-errors .pi { font-size: 0.75rem; }
  .ox-span-waterfall-legend { display: inline-flex; align-items: center; gap: 0.25rem; margin-inline-start: auto; }
  .ox-span-waterfall-swatch { width: 1rem; height: 0.5rem; border-radius: 2px; background: dt('oxspanwaterfall.bar.criticalColor'); }
  .ox-span-waterfall-grid { flex: 1 1 auto; min-height: 0; overflow: auto; background: dt('oxspanwaterfall.background'); font-size: dt('oxspanwaterfall.fontSize'); }
  .ox-span-waterfall-row {
    display: grid;
    grid-template-columns: minmax(9rem, 42%) minmax(0, 1fr);
    border-bottom: 1px solid dt('oxspanwaterfall.borderColor');
  }
  .ox-span-waterfall-item { cursor: pointer; }
  .ox-span-waterfall-item:hover { background: dt('oxspanwaterfall.hoverBackground'); }
  .ox-span-waterfall-item:focus-visible { outline: 2px solid dt('oxspanwaterfall.focusRingColor'); outline-offset: -2px; }
  .ox-span-waterfall-item.ox-span-waterfall-item-selected { background: dt('oxspanwaterfall.selected.background'); color: dt('oxspanwaterfall.selected.color'); }
  .ox-span-waterfall-head {
    position: sticky;
    top: 0;
    z-index: 1;
    background: dt('oxspanwaterfall.head.background');
    color: dt('oxspanwaterfall.head.color');
  }
  .ox-span-waterfall-name {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    min-width: 0;
    padding: dt('oxspanwaterfall.row.paddingY') 0.5rem dt('oxspanwaterfall.row.paddingY') calc(0.375rem + var(--ox-span-depth, 0) * dt('oxspanwaterfall.indent'));
    border-inline-end: 1px solid dt('oxspanwaterfall.borderColor');
  }
  .ox-span-waterfall-twisty { flex: none; width: 0.875rem; font-size: 0.625rem; text-align: center; }
  .ox-span-waterfall-error-icon { flex: none; color: dt('oxspanwaterfall.error.color'); font-size: 0.75rem; }
  .ox-span-waterfall-group {
    flex: none;
    max-width: 45%;
    overflow: hidden;
    padding: 0 0.25rem;
    border-radius: dt('oxspanwaterfall.group.borderRadius');
    background: dt('oxspanwaterfall.group.background');
    font-size: dt('oxspanwaterfall.group.fontSize');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-span-waterfall-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-span-waterfall-time { position: relative; min-height: 1.25rem; margin: 0 3.25rem 0 0.25rem; }
  .ox-span-waterfall-head .ox-span-waterfall-name,
  .ox-span-waterfall-head .ox-span-waterfall-time { padding-block: dt('oxspanwaterfall.row.paddingY'); }
  .ox-span-waterfall-tick {
    position: absolute;
    top: dt('oxspanwaterfall.row.paddingY');
    padding-inline-start: 0.25rem;
    border-inline-start: 1px solid dt('oxspanwaterfall.borderColor');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-span-waterfall-bar {
    position: absolute;
    top: calc(50% - dt('oxspanwaterfall.bar.height') / 2);
    height: dt('oxspanwaterfall.bar.height');
    min-width: 2px;
    border-radius: dt('oxspanwaterfall.bar.borderRadius');
    background: dt('oxspanwaterfall.bar.color');
  }
  .ox-span-waterfall-bar-critical { background: dt('oxspanwaterfall.bar.criticalColor'); }
  .ox-span-waterfall-item-error .ox-span-waterfall-bar {
    background: repeating-linear-gradient(135deg, dt('oxspanwaterfall.error.color') 0 4px, color-mix(in srgb, dt('oxspanwaterfall.error.color') 55%, transparent) 4px 8px);
  }
  .ox-span-waterfall-item-error .ox-span-waterfall-bar-critical { outline: 2px solid dt('oxspanwaterfall.focusRingColor'); outline-offset: -1px; }
  .ox-span-waterfall-duration {
    position: absolute;
    top: 50%;
    padding-inline-start: 0.25rem;
    transform: translateY(-50%);
    color: dt('oxspanwaterfall.duration.color');
    font-size: dt('oxspanwaterfall.duration.fontSize');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-span-waterfall-empty { margin: 0; padding: 0.75rem; color: dt('oxspanwaterfall.empty.color'); }
  @container (max-width: 30rem) {
    .ox-span-waterfall-row { grid-template-columns: 56% minmax(0, 1fr); }
    .ox-span-waterfall-time { margin-inline-end: 2.75rem; }
  }
`;

const classes = {
  root: 'ox-span-waterfall p-component',
  summary: 'ox-span-waterfall-summary',
  total: 'ox-span-waterfall-total',
  count: 'ox-span-waterfall-count',
  errors: 'ox-span-waterfall-errors',
  legend: 'ox-span-waterfall-legend',
  swatch: 'ox-span-waterfall-swatch',
  state: 'ox-span-waterfall-state',
  grid: 'ox-span-waterfall-grid',
  head: 'ox-span-waterfall-row ox-span-waterfall-head',
  headName: 'ox-span-waterfall-name ox-span-waterfall-head-name',
  headTime: 'ox-span-waterfall-time ox-span-waterfall-head-time',
  tick: 'ox-span-waterfall-tick',
  item: ({ selected, error }: { selected?: boolean; error?: boolean }) => ['ox-span-waterfall-row ox-span-waterfall-item', { 'ox-span-waterfall-item-selected': selected, 'ox-span-waterfall-item-error': error }],
  name: 'ox-span-waterfall-name',
  twisty: 'ox-span-waterfall-twisty',
  errorIcon: 'ox-span-waterfall-error-icon',
  group: 'ox-span-waterfall-group',
  label: 'ox-span-waterfall-label',
  time: 'ox-span-waterfall-time',
  bar: ({ critical }: { critical?: boolean }) => ['ox-span-waterfall-bar', { 'ox-span-waterfall-bar-critical': critical }],
  duration: 'ox-span-waterfall-duration',
  empty: 'ox-span-waterfall-empty',
};

@Injectable()
export class SpanWaterfallStyle extends OxStyle {
  override name = 'oxspanwaterfall';
  override tokens = spanWaterfallTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SpanWaterfallClasses {
  root = 'ox-span-waterfall',
  summary = 'ox-span-waterfall-summary',
  total = 'ox-span-waterfall-total',
  count = 'ox-span-waterfall-count',
  errors = 'ox-span-waterfall-errors',
  legend = 'ox-span-waterfall-legend',
  swatch = 'ox-span-waterfall-swatch',
  state = 'ox-span-waterfall-state',
  grid = 'ox-span-waterfall-grid',
  head = 'ox-span-waterfall-head',
  headName = 'ox-span-waterfall-head-name',
  headTime = 'ox-span-waterfall-head-time',
  tick = 'ox-span-waterfall-tick',
  item = 'ox-span-waterfall-item',
  name = 'ox-span-waterfall-name',
  twisty = 'ox-span-waterfall-twisty',
  errorIcon = 'ox-span-waterfall-error-icon',
  group = 'ox-span-waterfall-group',
  label = 'ox-span-waterfall-label',
  time = 'ox-span-waterfall-time',
  bar = 'ox-span-waterfall-bar',
  duration = 'ox-span-waterfall-duration',
  empty = 'ox-span-waterfall-empty',
}
