import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { statusMatrixTokens } from './status-matrix-tokens';

/** The CSS of `ox-status-matrix`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-status-matrix { display: flex; flex-direction: column; gap: 0.5rem; min-width: 0; font-size: dt('oxstatusmatrix.fontSize'); }
  .ox-status-matrix-scroll {
    max-height: 100%;
    overflow: auto;
    border: 1px solid dt('oxstatusmatrix.borderColor');
    border-radius: dt('oxstatusmatrix.borderRadius');
    background: dt('oxstatusmatrix.background');
  }
  .ox-status-matrix-table { width: 100%; border-collapse: separate; border-spacing: 0; }
  .ox-status-matrix-table th,
  .ox-status-matrix-table td {
    padding: dt('oxstatusmatrix.cell.padding');
    border-bottom: 1px solid dt('oxstatusmatrix.borderColor');
    background: dt('oxstatusmatrix.background');
    font-weight: 400;
    text-align: start;
  }
  .ox-status-matrix-column {
    position: sticky;
    top: 0;
    z-index: 2;
    min-width: dt('oxstatusmatrix.column.minWidth');
    padding: dt('oxstatusmatrix.header.padding');
    text-align: center;
    vertical-align: bottom;
  }
  .ox-status-matrix-corner,
  .ox-status-matrix-row {
    position: sticky;
    left: 0;
    z-index: 1;
    min-width: dt('oxstatusmatrix.row.minWidth');
    padding: dt('oxstatusmatrix.row.padding');
    border-right: 1px solid dt('oxstatusmatrix.borderColor');
  }
  .ox-status-matrix-table thead .ox-status-matrix-corner { position: sticky; top: 0; z-index: 3; color: dt('oxstatusmatrix.header.mutedColor'); font-size: dt('oxstatusmatrix.header.fontSize'); }
  .ox-status-matrix-label,
  .ox-status-matrix-hint { display: block; white-space: nowrap; }
  .ox-status-matrix-label { color: dt('oxstatusmatrix.header.color'); font-weight: 600; }
  .ox-status-matrix-hint { color: dt('oxstatusmatrix.header.mutedColor'); font-size: dt('oxstatusmatrix.header.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-status-matrix-table tbody tr:last-child > * { border-bottom: 0; }
  .ox-status-matrix-cell {
    --ox-status-tone: dt('oxstatusmatrix.secondary.color');
    display: flex;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    width: 100%;
    min-height: dt('oxstatusmatrix.cell.minHeight');
    padding: 0 0.375rem;
    border: 1px solid transparent;
    border-radius: dt('oxstatusmatrix.cell.borderRadius');
    background: color-mix(in srgb, var(--ox-status-tone) dt('oxstatusmatrix.cell.mix'), dt('oxstatusmatrix.background'));
    color: var(--ox-status-tone);
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }
  .ox-status-matrix-cell:hover { background: color-mix(in srgb, var(--ox-status-tone) dt('oxstatusmatrix.cell.hoverMix'), dt('oxstatusmatrix.background')); }
  .ox-status-matrix-cell:focus-visible { outline: 2px solid dt('oxstatusmatrix.cell.focusRingColor'); outline-offset: -2px; }
  .ox-status-matrix-cell-success { --ox-status-tone: dt('oxstatusmatrix.success.color'); }
  .ox-status-matrix-cell-info { --ox-status-tone: dt('oxstatusmatrix.info.color'); }
  .ox-status-matrix-cell-warn { --ox-status-tone: dt('oxstatusmatrix.warn.color'); }
  .ox-status-matrix-cell-danger { --ox-status-tone: dt('oxstatusmatrix.danger.color'); }
  .ox-status-matrix-cell-marked { border-style: dashed; border-color: var(--ox-status-tone); }
  .ox-status-matrix-cell-selected { border-style: solid; border-color: dt('oxstatusmatrix.cell.selectedBorderColor'); box-shadow: 0 0 0 1px dt('oxstatusmatrix.cell.selectedBorderColor'); }
  .ox-status-matrix-cell-empty { opacity: 0.5; }
  .ox-status-matrix-text { color: dt('oxstatusmatrix.cell.textColor'); white-space: nowrap; }
  .ox-status-matrix-icon { color: var(--ox-status-tone); }
  .ox-status-matrix-empty { padding: 1.5rem 0.75rem; color: dt('oxstatusmatrix.header.mutedColor'); text-align: center; }
  .ox-status-matrix-legend { display: flex; flex-wrap: wrap; gap: dt('oxstatusmatrix.legend.gap'); margin: 0; padding: 0; list-style: none; color: dt('oxstatusmatrix.legend.color'); }
  .ox-status-matrix-legend-item { --ox-status-tone: dt('oxstatusmatrix.secondary.color'); display: inline-flex; align-items: center; gap: 0.25rem; }
  .ox-status-matrix-legend-item.ox-status-matrix-cell-success { --ox-status-tone: dt('oxstatusmatrix.success.color'); }
  .ox-status-matrix-legend-item.ox-status-matrix-cell-info { --ox-status-tone: dt('oxstatusmatrix.info.color'); }
  .ox-status-matrix-legend-item.ox-status-matrix-cell-warn { --ox-status-tone: dt('oxstatusmatrix.warn.color'); }
  .ox-status-matrix-legend-item.ox-status-matrix-cell-danger { --ox-status-tone: dt('oxstatusmatrix.danger.color'); }
`;

const classes = {
  root: 'ox-status-matrix p-component',
  scroll: 'ox-status-matrix-scroll',
  table: 'ox-status-matrix-table',
  corner: 'ox-status-matrix-corner',
  column: 'ox-status-matrix-column',
  row: 'ox-status-matrix-row',
  label: 'ox-status-matrix-label',
  hint: 'ox-status-matrix-hint',
  gridcell: 'ox-status-matrix-gridcell',
  cell: ({ severity, marked, empty, selected }: { severity: string; marked?: boolean; empty?: boolean; selected?: boolean }) => [
    'ox-status-matrix-cell',
    `ox-status-matrix-cell-${severity}`,
    { 'ox-status-matrix-cell-marked': marked, 'ox-status-matrix-cell-empty': empty, 'ox-status-matrix-cell-selected': selected },
  ],
  icon: 'ox-status-matrix-icon',
  text: 'ox-status-matrix-text',
  empty: 'ox-status-matrix-empty',
  legend: 'ox-status-matrix-legend',
  legendItem: ({ severity }: { severity: string }) => ['ox-status-matrix-legend-item', `ox-status-matrix-cell-${severity}`],
};

@Injectable()
export class StatusMatrixStyle extends OxStyle {
  override name = 'oxstatusmatrix';
  override tokens = statusMatrixTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum StatusMatrixClasses {
  root = 'ox-status-matrix',
  scroll = 'ox-status-matrix-scroll',
  table = 'ox-status-matrix-table',
  corner = 'ox-status-matrix-corner',
  column = 'ox-status-matrix-column',
  row = 'ox-status-matrix-row',
  label = 'ox-status-matrix-label',
  hint = 'ox-status-matrix-hint',
  gridcell = 'ox-status-matrix-gridcell',
  cell = 'ox-status-matrix-cell',
  icon = 'ox-status-matrix-icon',
  text = 'ox-status-matrix-text',
  empty = 'ox-status-matrix-empty',
  legend = 'ox-status-matrix-legend',
  legendItem = 'ox-status-matrix-legend-item',
}
