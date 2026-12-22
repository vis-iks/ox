import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { pivotTokens } from './pivot-tokens';

/** The CSS of `ox-pivot`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-pivot {
    display: flex;
    flex-direction: column;
    gap: dt('oxpivot.root.gap');
    min-width: 0;
  }
  .ox-pivot-wrap {
    overflow: auto;
    border: 1px solid dt('oxpivot.wrap.border.color');
    border-radius: dt('oxpivot.wrap.border.radius');
  }
  .ox-pivot-wrap:focus-visible {
    outline: 2px solid dt('oxpivot.wrap.focus.ring.color');
  }
  .ox-pivot-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: dt('oxpivot.cell.font.size');
    font-variant-numeric: tabular-nums;
  }
  .ox-pivot-table th,
  .ox-pivot-table td {
    padding: dt('oxpivot.cell.padding.y') dt('oxpivot.cell.padding.x');
    border-bottom: 1px solid dt('oxpivot.cell.border.color');
    white-space: nowrap;
  }
  .ox-pivot-dense th,
  .ox-pivot-dense td {
    padding: dt('oxpivot.dense.padding.y') dt('oxpivot.dense.padding.x');
    font-size: dt('oxpivot.dense.font.size');
  }
  .ox-pivot-table thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: dt('oxpivot.header.background');
    color: dt('oxpivot.header.color');
    font-weight: 600;
  }
  .ox-pivot-corner,
  .ox-pivot-row-header {
    position: sticky;
    left: 0;
    z-index: 1;
    background: dt('oxpivot.header.background');
    text-align: left;
  }
  .ox-pivot-corner {
    z-index: 2;
    color: dt('oxpivot.header.corner.color');
  }
  .ox-pivot-row-header { font-weight: 500; }
  .ox-pivot-column-header,
  .ox-pivot-cell { text-align: right; }
  .ox-pivot-cell {
    background: color-mix(in srgb, dt('oxpivot.heat.color') var(--ox-pivot-heat, 0%), transparent);
  }
  .ox-pivot-cell-selected {
    outline: 2px solid dt('oxpivot.selected.color');
    outline-offset: -2px;
  }
  .ox-pivot-row-selected .ox-pivot-row-header { color: dt('oxpivot.selected.color'); }
  .ox-pivot-table .ox-pivot-total {
    background: dt('oxpivot.total.background');
    font-weight: 600;
  }
  .ox-pivot-grand { color: dt('oxpivot.selected.color'); }
  .ox-pivot-button {
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: inherit;
    cursor: pointer;
  }
  .ox-pivot-button:hover { text-decoration: underline; }
  .ox-pivot-button:focus-visible {
    outline: 2px solid dt('oxpivot.wrap.focus.ring.color');
    outline-offset: 2px;
  }
  .ox-pivot-summary {
    margin: 0;
    color: dt('oxpivot.summary.color');
    font-size: dt('oxpivot.summary.font.size');
  }
`;

interface Params {
  instance?: unknown;
  selected?: boolean;
  total?: boolean;
  grand?: boolean;
}

const classes = {
  root: 'ox-pivot p-component',
  wrap: 'ox-pivot-wrap',
  table: ({ instance }: { instance: { dense(): boolean } }) => ['ox-pivot-table', { 'ox-pivot-dense': instance.dense() }],
  corner: 'ox-pivot-corner',
  columnHeader: ({ total }: Params) => ['ox-pivot-column-header', { 'ox-pivot-total': total }],
  row: ({ selected }: Params) => ({ 'ox-pivot-row-selected': selected }),
  rowHeader: ({ total }: Params) => ['ox-pivot-row-header', { 'ox-pivot-total': total }],
  cell: ({ selected, total, grand }: Params) => [
    'ox-pivot-cell',
    { 'ox-pivot-cell-selected': selected, 'ox-pivot-total': total, 'ox-pivot-grand': grand },
  ],
  button: 'ox-pivot-button',
  value: 'ox-pivot-value',
  summary: 'ox-pivot-summary',
};

@Injectable()
export class PivotStyle extends OxStyle {
  override name = 'oxpivot';
  override tokens = pivotTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PivotClasses {
  root = 'ox-pivot',
  wrap = 'ox-pivot-wrap',
  table = 'ox-pivot-table',
  corner = 'ox-pivot-corner',
  columnHeader = 'ox-pivot-column-header',
  rowHeader = 'ox-pivot-row-header',
  cell = 'ox-pivot-cell',
  button = 'ox-pivot-button',
  value = 'ox-pivot-value',
  summary = 'ox-pivot-summary',
}
