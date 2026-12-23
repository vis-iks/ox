import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { pivotTokens } from './pivot-tokens';

/** The CSS of `ox-pivot`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-pivot { position: relative; display: flex; flex-direction: column; min-width: 0; color: dt('oxpivot.color'); }
  .ox-pivot-wrap { min-height: 0; overflow: auto; outline-color: transparent; }
  .ox-pivot-table { width: 100%; border-collapse: separate; border-spacing: 0; font-variant-numeric: tabular-nums; }
  .ox-pivot-table th,
  .ox-pivot-table td { padding: dt('oxpivot.cell.padding'); white-space: nowrap; }
  .ox-pivot-table thead th,
  .ox-pivot-table tbody > tr > * { border-block-end: 1px solid dt('oxpivot.border.color'); }
  /* The shaded tiles are the rows; lines between them would box each one in twice. */
  .ox-pivot-shaded tbody > tr:not(:last-child) > * { border-block-end: 0; }
  .ox-pivot-table thead th { position: sticky; top: 0; z-index: 1; background: dt('oxpivot.background'); font-weight: dt('oxpivot.header.font.weight'); }
  .ox-pivot-table .ox-pivot-corner,
  .ox-pivot-row-header { position: sticky; inset-inline-start: 0; z-index: 1; background: dt('oxpivot.background'); text-align: start; }
  .ox-pivot-table .ox-pivot-corner { z-index: 2; }
  .ox-pivot-row-header { font-weight: dt('oxpivot.row.header.font.weight'); }
  .ox-pivot-column-header,
  .ox-pivot-cell { text-align: end; }
  .ox-pivot-table .ox-pivot-total { font-weight: dt('oxpivot.total.font.weight'); }

  /* What is in a cell brings its own padding, so that its ground is a tile and its number lines up with the heading. */
  .ox-pivot-table .ox-pivot-cell:not(.ox-pivot-total) { padding: dt('oxpivot.tile.gap'); }
  .ox-pivot-button,
  .ox-pivot-value {
    display: block;
    box-sizing: border-box;
    width: 100%;
    padding: dt('oxpivot.tile.padding');
    border: 0;
    border-radius: dt('oxpivot.tile.border.radius');
    background: color-mix(in srgb, dt('oxpivot.heat.color') var(--ox-pivot-heat, 0%), transparent);
    color: inherit;
    font: inherit;
    text-align: inherit;
  }
  .ox-pivot-button {
    outline-color: transparent;
    cursor: pointer;
    transition: background dt('oxpivot.transition.duration'), color dt('oxpivot.transition.duration');
  }
  .ox-pivot-button:hover { background: dt('oxpivot.tile.hover.background'); }
  .ox-pivot-shaded .ox-pivot-button:hover { background: color-mix(in srgb, dt('oxpivot.heat.color') calc(var(--ox-pivot-heat, 0%) + 12%), transparent); }
  /* The outline tells it from a shaded one, which has the same colour. */
  .ox-pivot-table .ox-pivot-cell-selected > :not(:focus-visible) { box-shadow: inset 0 0 0 1px dt('oxpivot.tile.selected.border.color'); }
  .ox-pivot-table .ox-pivot-cell-selected > * { background: dt('oxpivot.tile.selected.background'); color: dt('oxpivot.tile.selected.color'); font-weight: dt('oxpivot.total.font.weight'); }
  .ox-pivot-dense { font-size: dt('oxpivot.dense.font.size'); }
  .ox-pivot-dense th,
  .ox-pivot-dense td { padding: dt('oxpivot.dense.padding'); }
  .ox-pivot-dense .ox-pivot-button,
  .ox-pivot-dense .ox-pivot-value { padding: dt('oxpivot.dense.tile.padding'); }
  .ox-pivot-wrap:focus-visible,
  .ox-pivot-button:focus-visible {
    box-shadow: dt('oxpivot.focus.ring.shadow');
    outline: dt('oxpivot.focus.ring.width') dt('oxpivot.focus.ring.style') dt('oxpivot.focus.ring.color');
    outline-offset: dt('oxpivot.focus.ring.offset');
  }
  .ox-pivot-summary { margin: 0; padding: dt('oxpivot.summary.padding'); color: dt('oxpivot.summary.color'); font-size: dt('oxpivot.summary.font.size'); }
  .ox-pivot-summary-spoken { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) {
    .ox-pivot-button { transition: none; }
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
  table: ({ instance }: { instance: { dense(): boolean; heat(): boolean } }) => ['ox-pivot-table', { 'ox-pivot-dense': instance.dense(), 'ox-pivot-shaded': instance.heat() }],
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
  summary: ({ spoken }: { spoken?: boolean } = {}) => ['ox-pivot-summary', { 'ox-pivot-summary-spoken': spoken }],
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
