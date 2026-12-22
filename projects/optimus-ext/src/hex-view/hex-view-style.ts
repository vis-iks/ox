import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { hexViewTokens } from './hex-view-tokens';

/** The CSS of `ox-hex-view`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-hex-view { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .ox-hex-view-size,
  .ox-hex-view-note,
  .ox-hex-view-hint { margin: 0; color: dt('oxhexview.status.color'); font-size: dt('oxhexview.fontSize'); }
  .ox-hex-view-grid {
    max-height: dt('oxhexview.maxHeight');
    margin: 0;
    padding: 0.25rem 0;
    overflow: auto;
    border: 1px solid dt('oxhexview.borderColor');
    border-radius: dt('oxhexview.borderRadius');
    background: dt('oxhexview.background');
    font-family: dt('oxhexview.fontFamily');
    font-size: dt('oxhexview.fontSize');
    line-height: 1.6;
    cursor: default;
    user-select: none;
  }
  .ox-hex-view-grid:focus-visible { outline: 2px solid dt('oxhexview.focusRingColor'); outline-offset: -2px; }
  .ox-hex-view-row { display: flex; gap: 1rem; padding: 0 0.75rem; white-space: nowrap; }
  .ox-hex-view-head { color: dt('oxhexview.head.color'); font-family: var(--p-font-family, inherit); font-size: dt('oxhexview.head.fontSize'); font-weight: 600; text-transform: uppercase; }
  .ox-hex-view-offset { flex: none; width: 4.75rem; color: dt('oxhexview.offset.color'); }
  .ox-hex-view-bytes { flex: none; width: calc(var(--ox-hex-per-row) * 2.65ch); }
  .ox-hex-view-byte { display: inline-block; width: 2ch; margin-inline-end: 0.65ch; border-radius: 2px; text-align: center; }
  .ox-hex-view-byte:nth-child(8n) { margin-inline-end: 1.3ch; }
  .ox-hex-view-char { display: inline-block; width: 1ch; border-radius: 1px; }
  .ox-hex-view-char-dot { color: dt('oxhexview.nonPrintable.color'); }
  .ox-hex-view-byte,
  .ox-hex-view-char { cursor: pointer; }
  .ox-hex-view-selected { background: dt('oxhexview.selected.background'); color: dt('oxhexview.selected.color'); }
  .ox-hex-view-cursor { outline: 1px solid dt('oxhexview.cursor.borderColor'); }
  .ox-hex-view-selection { display: flex; align-items: center; gap: 0.5rem; min-height: 2rem; color: dt('oxhexview.status.color'); font-size: dt('oxhexview.fontSize'); font-variant-numeric: tabular-nums; }
`;

const classes = {
  root: 'ox-hex-view p-component',
  size: 'ox-hex-view-size',
  grid: 'ox-hex-view-grid',
  head: 'ox-hex-view-row ox-hex-view-head',
  row: 'ox-hex-view-row',
  offset: 'ox-hex-view-offset',
  bytes: 'ox-hex-view-bytes',
  byte: ({ selected, cursor }: { selected?: boolean; cursor?: boolean }) => ['ox-hex-view-byte', { 'ox-hex-view-selected': selected, 'ox-hex-view-cursor': cursor }],
  ascii: 'ox-hex-view-ascii',
  char: ({ selected, cursor, dot }: { selected?: boolean; cursor?: boolean; dot?: boolean }) => [
    'ox-hex-view-char',
    { 'ox-hex-view-selected': selected, 'ox-hex-view-cursor': cursor, 'ox-hex-view-char-dot': dot },
  ],
  note: 'ox-hex-view-note',
  selection: 'ox-hex-view-selection',
  hint: 'ox-hex-view-hint',
  copy: 'ox-hex-view-copy',
};

@Injectable()
export class HexViewStyle extends OxStyle {
  override name = 'oxhexview';
  override tokens = hexViewTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum HexViewClasses {
  root = 'ox-hex-view',
  size = 'ox-hex-view-size',
  grid = 'ox-hex-view-grid',
  head = 'ox-hex-view-head',
  row = 'ox-hex-view-row',
  offset = 'ox-hex-view-offset',
  bytes = 'ox-hex-view-bytes',
  byte = 'ox-hex-view-byte',
  ascii = 'ox-hex-view-ascii',
  char = 'ox-hex-view-char',
  note = 'ox-hex-view-note',
  selection = 'ox-hex-view-selection',
  hint = 'ox-hex-view-hint',
  copy = 'ox-hex-view-copy',
}
