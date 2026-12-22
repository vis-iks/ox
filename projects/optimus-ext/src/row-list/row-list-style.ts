import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { rowListTokens } from './row-list-tokens';

/** The CSS of `oxRowList` and `oxRow`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-row-list { margin: 0; padding: 0; list-style: none; }
  .ox-row {
    --ox-row-lines: 1.25rem;
    display: flex;
    align-items: center;
    gap: dt('oxrowlist.row.gap');
    box-sizing: border-box;
    width: 100%;
    min-height: calc(var(--ox-row-lines) + 0.75rem + 1px);
    padding: dt('oxrowlist.row.padding');
    border: 0;
    border-bottom: 1px solid dt('oxrowlist.row.borderColor');
    background: none;
    color: dt('oxrowlist.row.color');
    font: inherit;
    font-size: dt('oxrowlist.row.fontSize');
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .ox-row-two-line { --ox-row-lines: 2.375rem; }
  .ox-row-dense { min-height: calc(var(--ox-row-lines) + 0.5rem + 1px); padding: dt('oxrowlist.row.densePadding'); }
  .ox-row:hover { background: dt('oxrowlist.row.hoverBackground'); }
  .ox-row-selected,
  .ox-row-selected:hover { background: dt('oxrowlist.row.selectedBackground'); color: dt('oxrowlist.row.selectedColor'); }
  .ox-row:focus-visible { outline: 2px solid dt('oxrowlist.row.focusRingColor'); outline-offset: -2px; }
  .ox-row-icon { flex: none; color: dt('oxrowlist.meta.color'); }
  .ox-row-main { display: flex; flex: 1; flex-direction: column; min-width: 0; }
  .ox-row-name { overflow: hidden; font-weight: dt('oxrowlist.name.fontWeight'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-row-meta { overflow: hidden; color: dt('oxrowlist.meta.color'); font-size: dt('oxrowlist.meta.fontSize'); text-overflow: ellipsis; white-space: nowrap; }
`;

const classes = {
  root: 'ox-row-list p-component',
  row: ({ instance }: { instance: { selected(): boolean; meta(): string | null; dense(): boolean } }) => [
    'ox-row p-component',
    { 'ox-row-selected': instance.selected(), 'ox-row-two-line': !!instance.meta(), 'ox-row-dense': instance.dense() },
  ],
  icon: 'ox-row-icon',
  main: 'ox-row-main',
  name: 'ox-row-name',
  meta: 'ox-row-meta',
};

@Injectable()
export class RowListStyle extends OxStyle {
  override name = 'oxrowlist';
  override tokens = rowListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum RowListClasses {
  root = 'ox-row-list',
  row = 'ox-row',
  icon = 'ox-row-icon',
  main = 'ox-row-main',
  name = 'ox-row-name',
  meta = 'ox-row-meta',
}
