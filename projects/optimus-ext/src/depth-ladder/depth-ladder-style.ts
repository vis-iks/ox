import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { depthLadderTokens } from './depth-ladder-tokens';

/** The CSS of `ox-depth-ladder`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-depth-ladder {
    display: block;
    min-width: dt('oxdepthladder.root.min.width');
    font-size: dt('oxdepthladder.root.font.size');
    font-variant-numeric: tabular-nums;
  }
  .ox-depth-ladder-table {
    width: 100%;
    border-collapse: collapse;
  }
  .ox-depth-ladder-header,
  .ox-depth-ladder-cell,
  .ox-depth-ladder-button {
    padding: dt('oxdepthladder.cell.padding.y') dt('oxdepthladder.cell.padding.x');
    text-align: right;
  }
  .ox-depth-ladder-header {
    color: dt('oxdepthladder.header.color');
    font-size: dt('oxdepthladder.header.font.size');
    font-weight: normal;
  }
  .ox-depth-ladder-header:first-child,
  .ox-depth-ladder-value-cell,
  .ox-depth-ladder-button {
    text-align: left;
  }
  .ox-depth-ladder-primary { --ox-depth-ladder-color: dt('oxdepthladder.primary.color'); }
  .ox-depth-ladder-secondary { --ox-depth-ladder-color: dt('oxdepthladder.secondary.color'); }
  .ox-depth-ladder-success { --ox-depth-ladder-color: dt('oxdepthladder.success.color'); }
  .ox-depth-ladder-warn { --ox-depth-ladder-color: dt('oxdepthladder.warn.color'); }
  .ox-depth-ladder-danger { --ox-depth-ladder-color: dt('oxdepthladder.danger.color'); }
  .ox-depth-ladder-row {
    cursor: pointer;
    background: linear-gradient(
      to left,
      color-mix(in srgb, var(--ox-depth-ladder-color) dt('oxdepthladder.depth.opacity'), transparent) calc(var(--ox-depth-ladder-depth, 0) * 100%),
      transparent 0
    );
  }
  .ox-depth-ladder-row:hover {
    background-color: dt('oxdepthladder.row.hover.background');
  }
  .ox-depth-ladder-row-selected {
    box-shadow: inset 2px 0 0 dt('oxdepthladder.selected.color');
    background-color: dt('oxdepthladder.selected.background');
  }
  .ox-depth-ladder-button {
    width: 100%;
    border: 0;
    background: transparent;
    color: var(--ox-depth-ladder-color);
    font: inherit;
    cursor: pointer;
  }
  .ox-depth-ladder-button:focus-visible {
    outline: 1px solid dt('oxdepthladder.selected.color');
    outline-offset: -1px;
  }
  .ox-depth-ladder-total { color: dt('oxdepthladder.total.color'); }
  .ox-depth-ladder-spread {
    padding: dt('oxdepthladder.spread.padding.y') dt('oxdepthladder.spread.padding.x');
    border-block: 1px solid dt('oxdepthladder.spread.border.color');
    color: dt('oxdepthladder.spread.color');
    font-size: dt('oxdepthladder.spread.font.size');
  }
  .ox-depth-ladder-spread-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .ox-depth-ladder-note {
    padding: 0 0.375rem;
    border: 1px dashed dt('oxdepthladder.note.border.color');
    border-radius: 999px;
  }
  .ox-depth-ladder-empty {
    padding: 0.5rem;
    color: dt('oxdepthladder.empty.color');
  }
`;

interface Params {
  severity?: string;
  selected?: boolean;
  total?: boolean;
}

const classes = {
  root: 'ox-depth-ladder p-component',
  table: 'ox-depth-ladder-table',
  header: 'ox-depth-ladder-header',
  row: ({ severity, selected }: Params) => [
    'ox-depth-ladder-row',
    `ox-depth-ladder-${severity}`,
    { 'ox-depth-ladder-row-selected': selected },
  ],
  valueCell: 'ox-depth-ladder-cell ox-depth-ladder-value-cell',
  button: 'ox-depth-ladder-button',
  cell: ({ total }: Params) => ['ox-depth-ladder-cell', { 'ox-depth-ladder-total': total }],
  spread: 'ox-depth-ladder-spread',
  spreadInner: 'ox-depth-ladder-spread-inner',
  note: 'ox-depth-ladder-note',
  empty: 'ox-depth-ladder-empty',
};

@Injectable()
export class DepthLadderStyle extends OxStyle {
  override name = 'oxdepthladder';
  override tokens = depthLadderTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DepthLadderClasses {
  root = 'ox-depth-ladder',
  table = 'ox-depth-ladder-table',
  header = 'ox-depth-ladder-header',
  row = 'ox-depth-ladder-row',
  valueCell = 'ox-depth-ladder-value-cell',
  button = 'ox-depth-ladder-button',
  cell = 'ox-depth-ladder-cell',
  spread = 'ox-depth-ladder-spread',
  note = 'ox-depth-ladder-note',
  empty = 'ox-depth-ladder-empty',
}
