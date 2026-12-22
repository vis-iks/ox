import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { jsonTreeTokens } from './json-tree-tokens';

/** The CSS of `ox-json-tree`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-jsontree {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .ox-jsontree-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxjsontree.bar.gap');
    padding-bottom: dt('oxjsontree.bar.gap');
  }
  .ox-jsontree-spacer { flex: 1; }
  .ox-jsontree-status {
    color: dt('oxjsontree.muted.color');
    font-size: dt('oxjsontree.status.font.size');
  }
  .ox-jsontree-tree {
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: dt('oxjsontree.tree.padding');
    overflow: auto;
    border: 1px solid dt('oxjsontree.tree.border.color');
    border-radius: dt('oxjsontree.tree.border.radius');
    background: dt('oxjsontree.tree.background');
    color: dt('oxjsontree.tree.color');
    font-family: dt('oxjsontree.tree.font.family');
    font-size: dt('oxjsontree.tree.font.size');
    line-height: 1.5;
    list-style: none;
    outline: none;
  }
  .ox-jsontree-tree:focus-visible {
    outline: dt('oxjsontree.focus.ring.width') dt('oxjsontree.focus.ring.style') dt('oxjsontree.focus.ring.color');
    outline-offset: -1px;
  }
  .ox-jsontree-line {
    display: flex;
    align-items: baseline;
    gap: dt('oxjsontree.line.gap');
    padding-right: dt('oxjsontree.line.padding');
    white-space: nowrap;
    cursor: default;
  }
  .ox-jsontree-line:hover { background: dt('oxjsontree.line.hover.background'); }
  .ox-jsontree-line-active {
    background: dt('oxjsontree.line.active.background');
    color: dt('oxjsontree.line.active.color');
  }
  .ox-jsontree-tree:focus-visible .ox-jsontree-line-active {
    outline: 1px solid dt('oxjsontree.focus.ring.color');
    outline-offset: -1px;
  }
  .ox-jsontree-caret {
    flex: none;
    display: inline-flex;
    width: 0.75rem;
    height: 0.75rem;
    align-self: center;
    color: dt('oxjsontree.muted.color');
    cursor: pointer;
  }
  .ox-jsontree-caret svg { width: 100%; height: 100%; }
  .ox-jsontree-key { color: dt('oxjsontree.key.color'); }
  .ox-jsontree-key-index { color: dt('oxjsontree.muted.color'); }
  .ox-jsontree-colon,
  .ox-jsontree-brace,
  .ox-jsontree-count { color: dt('oxjsontree.muted.color'); }
  .ox-jsontree-count {
    font-family: var(--p-font-family, sans-serif);
    font-size: dt('oxjsontree.status.font.size');
  }
  .ox-jsontree-value {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ox-jsontree-string { color: dt('oxjsontree.string.color'); }
  .ox-jsontree-number { color: dt('oxjsontree.number.color'); }
  .ox-jsontree-boolean { color: dt('oxjsontree.boolean.color'); }
  .ox-jsontree-null {
    color: dt('oxjsontree.muted.color');
    font-style: italic;
  }
  .ox-jsontree-type {
    margin-left: auto;
    padding-left: 1rem;
    color: dt('oxjsontree.muted.color');
    font-family: var(--p-font-family, sans-serif);
    font-size: dt('oxjsontree.type.font.size');
    opacity: 0;
  }
  .ox-jsontree-line:hover .ox-jsontree-type,
  .ox-jsontree-line-active .ox-jsontree-type { opacity: 1; }
`;

const classes = {
  root: 'ox-jsontree p-component',
  bar: 'ox-jsontree-bar',
  spacer: 'ox-jsontree-spacer',
  status: 'ox-jsontree-status',
  tree: 'ox-jsontree-tree',
  line: ({ active }: { active: boolean }) => ['ox-jsontree-line', { 'ox-jsontree-line-active': active }],
  caret: 'ox-jsontree-caret',
  key: ({ index }: { index: boolean }) => ['ox-jsontree-key', { 'ox-jsontree-key-index': index }],
  colon: 'ox-jsontree-colon',
  brace: 'ox-jsontree-brace',
  count: 'ox-jsontree-count',
  value: ({ type }: { type: string }) => ['ox-jsontree-value', `ox-jsontree-${type}`],
  type: 'ox-jsontree-type',
};

@Injectable()
export class JsonTreeStyle extends OxStyle {
  override name = 'oxjsontree';
  override tokens = jsonTreeTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum JsonTreeClasses {
  root = 'ox-jsontree',
  bar = 'ox-jsontree-bar',
  status = 'ox-jsontree-status',
  tree = 'ox-jsontree-tree',
  line = 'ox-jsontree-line',
  caret = 'ox-jsontree-caret',
  key = 'ox-jsontree-key',
  colon = 'ox-jsontree-colon',
  brace = 'ox-jsontree-brace',
  count = 'ox-jsontree-count',
  value = 'ox-jsontree-value',
  type = 'ox-jsontree-type',
}
