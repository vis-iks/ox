import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { departuresBoardTokens } from './departures-board-tokens';

/** The CSS of `ox-departures-board`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* Narrow by its own width, not the window's: a board in a side pane wraps too. */
  .ox-departuresboard { display: block; container-type: inline-size; min-width: 0; background: dt('oxdeparturesboard.background'); color: dt('oxdeparturesboard.color'); }
  .ox-departuresboard-table { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; }
  .ox-departuresboard-row {
    position: relative;
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
    padding: 0 dt('oxdeparturesboard.edge.padding');
    border-bottom: 1px solid dt('oxdeparturesboard.border.color');
    transition: background dt('oxdeparturesboard.transition.duration'), color dt('oxdeparturesboard.transition.duration');
  }
  .ox-departuresboard-row:last-child { border-bottom: 0 none; }
  .ox-departuresboard-pressable:hover { background: dt('oxdeparturesboard.row.hover.background'); color: dt('oxdeparturesboard.row.hover.color'); }
  .ox-departuresboard-heading { padding: dt('oxdeparturesboard.header.padding'); font-weight: dt('oxdeparturesboard.header.font.weight'); }
  .ox-departuresboard-cell { min-width: 0; padding: dt('oxdeparturesboard.cell.padding'); }
  .ox-departuresboard-cell:empty { padding-block: 0; }
  .ox-departuresboard-time { font-weight: dt('oxdeparturesboard.time.font.weight'); }
  .ox-departuresboard-line { display: flex; }
  .ox-departuresboard-line ox-transit-line { max-width: 10rem; }
  .ox-departuresboard-platform { display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem; }
  .ox-departuresboard-destination { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.75rem; }
  /* The link or button of a row covers all of it, so the row is pressed anywhere and read once. */
  .ox-departuresboard-name {
    margin: 0;
    padding: 0;
    border: 0 none;
    outline: 0 none;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: dt('oxdeparturesboard.destination.font.weight');
    text-align: start;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  a.ox-departuresboard-name, button.ox-departuresboard-name { cursor: pointer; }
  a.ox-departuresboard-name::after, button.ox-departuresboard-name::after { content: ''; position: absolute; inset: 0; }
  .ox-departuresboard-name:focus-visible::after {
    box-shadow: dt('oxdeparturesboard.row.focus.ring.shadow');
    outline: dt('oxdeparturesboard.row.focus.ring.width') dt('oxdeparturesboard.row.focus.ring.style') dt('oxdeparturesboard.row.focus.ring.color');
    outline-offset: dt('oxdeparturesboard.row.focus.ring.offset');
  }
  .ox-departuresboard-cancelled .ox-departuresboard-name { color: dt('oxdeparturesboard.note.color'); text-decoration: line-through; }
  .ox-departuresboard-off { color: dt('oxdeparturesboard.cancelled.color'); font-size: dt('oxdeparturesboard.note.font.size'); font-weight: 500; }
  .ox-departuresboard-note { min-width: 0; color: dt('oxdeparturesboard.note.color'); font-size: dt('oxdeparturesboard.note.font.size'); overflow-wrap: anywhere; }
  .ox-departuresboard-empty { grid-column: 1 / -1; padding: dt('oxdeparturesboard.empty.padding'); color: dt('oxdeparturesboard.empty.color'); }

  /* Two lines: the line under the destination. */
  @container (max-width: 34rem) {
    .ox-departuresboard-table { grid-template-columns: auto minmax(0, 1fr) auto; }
    .ox-departuresboard-row { grid-template-rows: auto auto; align-items: baseline; padding-block: 0.375rem; }
    .ox-departuresboard-head { display: none; }
    .ox-departuresboard-cell { padding-block: 0.125rem; }
    .ox-departuresboard-time { grid-area: 1 / 1; }
    .ox-departuresboard-destination { grid-area: 1 / 2; }
    .ox-departuresboard-platform { grid-area: 1 / 3; gap: 0.5rem; }
    .ox-departuresboard-cancelled .ox-departuresboard-destination { grid-column-end: -1; }
    .ox-departuresboard-line { grid-area: 2 / 2 / auto / -1; }
    .ox-departuresboard-note { flex-basis: 100%; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-departuresboard-row { transition: none; }
  }
`;

const classes = {
  root: 'ox-departuresboard p-component',
  table: 'ox-departuresboard-table',
  head: 'ox-departuresboard-row ox-departuresboard-head',
  heading: ({ column }: { column?: string } = {}) => ['ox-departuresboard-heading', { 'ox-departuresboard-platform': column === 'platform' }],
  row: ({ cancelled, pressable }: { cancelled: boolean; pressable: boolean }) => ['ox-departuresboard-row', { 'ox-departuresboard-cancelled': cancelled, 'ox-departuresboard-pressable': pressable }],
  cell: ({ column }: { column: string }) => ['ox-departuresboard-cell', `ox-departuresboard-${column}`],
  name: 'ox-departuresboard-name',
  off: 'ox-departuresboard-off',
  note: 'ox-departuresboard-note',
  empty: 'ox-departuresboard-empty',
};

@Injectable()
export class DeparturesBoardStyle extends OxStyle {
  override name = 'oxdeparturesboard';
  override tokens = departuresBoardTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DeparturesBoardClasses {
  root = 'ox-departuresboard',
  table = 'ox-departuresboard-table',
  head = 'ox-departuresboard-head',
  heading = 'ox-departuresboard-heading',
  row = 'ox-departuresboard-row',
  cell = 'ox-departuresboard-cell',
  name = 'ox-departuresboard-name',
  off = 'ox-departuresboard-off',
  note = 'ox-departuresboard-note',
  empty = 'ox-departuresboard-empty',
}
