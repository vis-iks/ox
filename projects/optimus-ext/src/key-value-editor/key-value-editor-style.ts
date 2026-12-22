import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { keyValueEditorTokens } from './key-value-editor-tokens';

/** The CSS of `ox-key-value-editor`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-key-value-editor {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: dt('oxkeyvalueeditor.root.gap');
    min-width: 0;
  }
  .ox-key-value-editor-grid {
    display: grid;
    grid-template-columns: 0 minmax(0, 1fr) dt('oxkeyvalueeditor.grid.valueColumn') auto;
    align-items: center;
    gap: dt('oxkeyvalueeditor.grid.rowGap') dt('oxkeyvalueeditor.grid.columnGap');
    width: 100%;
  }
  .ox-key-value-editor-toggles .ox-key-value-editor-grid {
    grid-template-columns: auto minmax(0, 1fr) dt('oxkeyvalueeditor.grid.valueColumn') auto;
  }
  .ox-key-value-editor-head {
    color: dt('oxkeyvalueeditor.head.color');
    font-size: dt('oxkeyvalueeditor.head.fontSize');
    font-weight: dt('oxkeyvalueeditor.head.fontWeight');
  }
  .ox-key-value-editor-tools { display: flex; align-items: center; }
  .ox-key-value-editor-field { width: 100%; min-width: 0; }
  .ox-key-value-editor-off { opacity: dt('oxkeyvalueeditor.off.opacity'); }
  .ox-key-value-editor-empty {
    margin: 0;
    color: dt('oxkeyvalueeditor.empty.color');
    font-size: dt('oxkeyvalueeditor.empty.fontSize');
  }
  /* Narrow: each row on two lines, key and its buttons above, value below the key. The first column
     spans both lines and the grid back-fills, so a row's buttons stay on its key's line. */
  @media (max-width: 40rem) {
    .ox-key-value-editor-grid,
    .ox-key-value-editor-toggles .ox-key-value-editor-grid { grid-template-columns: auto minmax(0, 1fr) auto; grid-auto-flow: dense; }
    .ox-key-value-editor-head { display: none; }
    .ox-key-value-editor-toggle { grid-column: 1; grid-row: span 2; align-self: start; }
    .ox-key-value-editor-key { grid-column: 2; }
    .ox-key-value-editor-tools { grid-column: 3; }
    .ox-key-value-editor-value { grid-column: 2 / 4; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { toggles(): boolean } }) => ['ox-key-value-editor p-component', { 'ox-key-value-editor-toggles': instance.toggles() }],
  grid: 'ox-key-value-editor-grid',
  head: 'ox-key-value-editor-head',
  toggle: 'ox-key-value-editor-toggle',
  key: ({ off }: { off: boolean }) => ['ox-key-value-editor-field ox-key-value-editor-key', { 'ox-key-value-editor-off': off }],
  value: ({ off }: { off: boolean }) => ['ox-key-value-editor-field ox-key-value-editor-value', { 'ox-key-value-editor-off': off }],
  tools: 'ox-key-value-editor-tools',
  secret: 'ox-key-value-editor-secret',
  reveal: 'ox-key-value-editor-reveal',
  remove: 'ox-key-value-editor-remove',
  empty: 'ox-key-value-editor-empty',
  add: 'ox-key-value-editor-add',
};

@Injectable()
export class KeyValueEditorStyle extends OxStyle {
  override name = 'oxkeyvalueeditor';
  override tokens = keyValueEditorTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum KeyValueEditorClasses {
  root = 'ox-key-value-editor',
  grid = 'ox-key-value-editor-grid',
  head = 'ox-key-value-editor-head',
  toggle = 'ox-key-value-editor-toggle',
  key = 'ox-key-value-editor-key',
  value = 'ox-key-value-editor-value',
  tools = 'ox-key-value-editor-tools',
  secret = 'ox-key-value-editor-secret',
  reveal = 'ox-key-value-editor-reveal',
  remove = 'ox-key-value-editor-remove',
  empty = 'ox-key-value-editor-empty',
  add = 'ox-key-value-editor-add',
}
