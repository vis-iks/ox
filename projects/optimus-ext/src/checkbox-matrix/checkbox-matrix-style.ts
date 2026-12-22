import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { checkboxMatrixTokens } from './checkbox-matrix-tokens';

/** The CSS of `ox-checkbox-matrix`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-checkbox-matrix { display: block; min-width: 0; min-height: 0; font-size: dt('oxcheckboxmatrix.fontSize'); }
  .ox-checkbox-matrix-scroll { max-height: 100%; overflow: auto; }
  .ox-checkbox-matrix-table { width: 100%; border-collapse: separate; border-spacing: 0; }
  .ox-checkbox-matrix-table th,
  .ox-checkbox-matrix-table td {
    padding: dt('oxcheckboxmatrix.cell.padding');
    border-bottom: 1px solid dt('oxcheckboxmatrix.borderColor');
    background: dt('oxcheckboxmatrix.background');
    font-weight: 400;
    text-align: start;
  }
  .ox-checkbox-matrix-column { position: sticky; top: 0; z-index: 2; min-width: dt('oxcheckboxmatrix.column.minWidth'); text-align: center; vertical-align: bottom; }
  .ox-checkbox-matrix-corner,
  .ox-checkbox-matrix-row,
  .ox-checkbox-matrix-group-name {
    position: sticky;
    left: 0;
    z-index: 1;
    min-width: dt('oxcheckboxmatrix.row.minWidth');
    border-right: 1px solid dt('oxcheckboxmatrix.borderColor');
  }
  .ox-checkbox-matrix-table thead .ox-checkbox-matrix-corner { top: 0; z-index: 3; color: dt('oxcheckboxmatrix.header.mutedColor'); font-size: dt('oxcheckboxmatrix.header.fontSize'); }
  .ox-checkbox-matrix-label,
  .ox-checkbox-matrix-hint { display: block; white-space: nowrap; }
  .ox-checkbox-matrix-column .ox-checkbox-matrix-label { font-weight: 600; }
  .ox-checkbox-matrix-hint { color: dt('oxcheckboxmatrix.header.mutedColor'); font-size: dt('oxcheckboxmatrix.header.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-checkbox-matrix-group-row > * { background: dt('oxcheckboxmatrix.group.background'); }
  .ox-checkbox-matrix-group-name { font-weight: 600; }
  .ox-checkbox-matrix-row-grouped .ox-checkbox-matrix-label,
  .ox-checkbox-matrix-row-grouped .ox-checkbox-matrix-hint { padding-inline-start: 0.75rem; }
  .ox-checkbox-matrix-cell { text-align: center; vertical-align: middle; }
  .ox-checkbox-matrix-cell-checked { background: dt('oxcheckboxmatrix.cell.checkedBackground'); }
  .ox-checkbox-matrix-lock { display: inline-flex; margin-inline-start: 0.25rem; color: dt('oxcheckboxmatrix.lock.color'); vertical-align: middle; cursor: help; }
  .ox-checkbox-matrix-lock:focus-visible { outline: 2px solid dt('oxcheckboxmatrix.lock.focusRingColor'); outline-offset: 2px; }
  .ox-checkbox-matrix-line:hover > * { background: dt('oxcheckboxmatrix.row.hoverBackground'); }
  .ox-checkbox-matrix-empty { padding: 1.5rem 0.75rem; color: dt('oxcheckboxmatrix.header.mutedColor'); text-align: center; }
  .ox-checkbox-matrix-table tbody tr:last-child > * { border-bottom: 0; }
`;

const classes = {
  root: 'ox-checkbox-matrix p-component',
  scroll: 'ox-checkbox-matrix-scroll',
  table: 'ox-checkbox-matrix-table',
  corner: 'ox-checkbox-matrix-corner',
  column: 'ox-checkbox-matrix-column',
  groupRow: 'ox-checkbox-matrix-group-row',
  groupName: 'ox-checkbox-matrix-group-name',
  line: 'ox-checkbox-matrix-line',
  row: ({ grouped }: { grouped?: boolean }) => ['ox-checkbox-matrix-row', { 'ox-checkbox-matrix-row-grouped': grouped }],
  label: 'ox-checkbox-matrix-label',
  hint: 'ox-checkbox-matrix-hint',
  cell: ({ checked }: { checked?: boolean }) => ['ox-checkbox-matrix-cell', { 'ox-checkbox-matrix-cell-checked': checked }],
  checkbox: 'ox-checkbox-matrix-checkbox',
  lock: 'ox-checkbox-matrix-lock',
  empty: 'ox-checkbox-matrix-empty',
};

@Injectable()
export class CheckboxMatrixStyle extends OxStyle {
  override name = 'oxcheckboxmatrix';
  override tokens = checkboxMatrixTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CheckboxMatrixClasses {
  root = 'ox-checkbox-matrix',
  scroll = 'ox-checkbox-matrix-scroll',
  table = 'ox-checkbox-matrix-table',
  corner = 'ox-checkbox-matrix-corner',
  column = 'ox-checkbox-matrix-column',
  groupRow = 'ox-checkbox-matrix-group-row',
  groupName = 'ox-checkbox-matrix-group-name',
  line = 'ox-checkbox-matrix-line',
  row = 'ox-checkbox-matrix-row',
  label = 'ox-checkbox-matrix-label',
  hint = 'ox-checkbox-matrix-hint',
  cell = 'ox-checkbox-matrix-cell',
  checkbox = 'ox-checkbox-matrix-checkbox',
  lock = 'ox-checkbox-matrix-lock',
  empty = 'ox-checkbox-matrix-empty',
}
