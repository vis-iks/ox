import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { statusMatrixTokens } from './status-matrix-tokens';

/** The CSS of `ox-status-matrix`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-status-matrix { display: flex; flex-direction: column; min-width: 0; color: dt('oxstatusmatrix.color'); }
  .ox-status-matrix-scroll { max-height: 100%; min-height: 0; overflow: auto; }
  .ox-status-matrix-table { width: 100%; border-collapse: separate; border-spacing: 0; }
  .ox-status-matrix-table th,
  .ox-status-matrix-table td {
    padding: dt('oxstatusmatrix.cell.padding');
    border-block-end: 1px solid dt('oxstatusmatrix.border.color');
    background: dt('oxstatusmatrix.background');
    font-weight: 400;
    text-align: start;
  }
  /* The headings and the row names stay in view while the rest scrolls under them. */
  .ox-status-matrix-column { position: sticky; top: 0; z-index: 2; min-width: dt('oxstatusmatrix.column.min.width'); vertical-align: bottom; }
  .ox-status-matrix-corner,
  .ox-status-matrix-row { position: sticky; inset-inline-start: 0; z-index: 1; min-width: dt('oxstatusmatrix.row.min.width'); }
  .ox-status-matrix-table .ox-status-matrix-corner { top: 0; z-index: 3; font-weight: dt('oxstatusmatrix.header.font.weight'); vertical-align: bottom; }
  .ox-status-matrix-label,
  .ox-status-matrix-hint { display: block; white-space: nowrap; }
  .ox-status-matrix-label { font-weight: dt('oxstatusmatrix.header.font.weight'); }
  .ox-status-matrix-hint { color: dt('oxstatusmatrix.hint.color'); font-size: dt('oxstatusmatrix.hint.font.size'); font-variant-numeric: tabular-nums; }

  /* As wide as what is in it, and out by its own padding so that lines up with the heading; its ::after takes a press anywhere in the table cell. */
  .ox-status-matrix-table .ox-status-matrix-gridcell { position: relative; }
  .ox-status-matrix-cell {
    display: inline-flex;
    align-items: center;
    gap: dt('oxstatusmatrix.status.gap');
    box-sizing: border-box;
    max-width: calc(100% + 1rem);
    margin-inline: -0.5rem;
    padding: dt('oxstatusmatrix.status.padding');
    border: 1px solid transparent;
    border-radius: dt('oxstatusmatrix.status.border.radius');
    outline-color: transparent;
    background: transparent;
    color: inherit;
    font: inherit;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    cursor: pointer;
    transition: background dt('oxstatusmatrix.transition.duration'), color dt('oxstatusmatrix.transition.duration');
  }
  .ox-status-matrix-cell::after { content: ''; position: absolute; inset: 0; }
  .ox-status-matrix-gridcell:hover .ox-status-matrix-cell { background: dt('oxstatusmatrix.status.hover.background'); }
  .ox-status-matrix-icon.pi { flex: none; font-size: inherit; }
  .ox-status-matrix-icon { color: dt('oxstatusmatrix.secondary.icon.color'); }
  .ox-status-matrix-cell-success .ox-status-matrix-icon { color: dt('oxstatusmatrix.success.icon.color'); }
  .ox-status-matrix-cell-info .ox-status-matrix-icon { color: dt('oxstatusmatrix.info.icon.color'); }
  .ox-status-matrix-cell-warn .ox-status-matrix-icon { color: dt('oxstatusmatrix.warn.icon.color'); }
  .ox-status-matrix-cell-danger .ox-status-matrix-icon { color: dt('oxstatusmatrix.danger.icon.color'); }
  /* Only what needs a look has a ground, the one of a tag. */
  .ox-status-matrix-gridcell .ox-status-matrix-cell-warn:not(.ox-status-matrix-cell-own) { background: dt('oxstatusmatrix.warn.background'); color: dt('oxstatusmatrix.warn.color'); }
  .ox-status-matrix-gridcell .ox-status-matrix-cell-danger:not(.ox-status-matrix-cell-own) { background: dt('oxstatusmatrix.danger.background'); color: dt('oxstatusmatrix.danger.color'); }
  .ox-status-matrix-cell:is(.ox-status-matrix-cell-warn, .ox-status-matrix-cell-danger):not(.ox-status-matrix-cell-own) .ox-status-matrix-icon { color: inherit; }
  .ox-status-matrix-cell-marked { border-color: dt('oxstatusmatrix.status.marked.border.color'); }
  .ox-status-matrix-gridcell .ox-status-matrix-cell.ox-status-matrix-cell-selected { border-color: transparent; background: dt('oxstatusmatrix.status.selected.background'); color: dt('oxstatusmatrix.status.selected.color'); }
  .ox-status-matrix-cell.ox-status-matrix-cell-selected .ox-status-matrix-icon { color: inherit; }
  .ox-status-matrix-cell:focus-visible {
    box-shadow: dt('oxstatusmatrix.status.focus.ring.shadow');
    outline: dt('oxstatusmatrix.status.focus.ring.width') dt('oxstatusmatrix.status.focus.ring.style') dt('oxstatusmatrix.status.focus.ring.color');
    outline-offset: dt('oxstatusmatrix.status.focus.ring.offset');
  }
  .ox-status-matrix-text { overflow: hidden; text-overflow: ellipsis; }
  .ox-status-matrix-table .ox-status-matrix-empty { padding-block: 1.5rem; color: dt('oxstatusmatrix.hint.color'); text-align: center; }
  .ox-status-matrix-legend { display: flex; flex-wrap: wrap; gap: dt('oxstatusmatrix.legend.gap'); margin: 0; padding: dt('oxstatusmatrix.legend.padding'); list-style: none; color: dt('oxstatusmatrix.legend.color'); font-size: dt('oxstatusmatrix.legend.font.size'); }
  .ox-status-matrix-legend-item { display: inline-flex; align-items: center; gap: 0.375rem; }
  @media (prefers-reduced-motion: reduce) {
    .ox-status-matrix-cell { transition: none; }
  }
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
  cell: ({ severity, marked, empty, selected, own }: { severity: string; marked?: boolean; empty?: boolean; selected?: boolean; own?: boolean }) => [
    'ox-status-matrix-cell',
    `ox-status-matrix-cell-${severity}`,
    { 'ox-status-matrix-cell-marked': marked, 'ox-status-matrix-cell-empty': empty, 'ox-status-matrix-cell-selected': selected, 'ox-status-matrix-cell-own': own },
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
