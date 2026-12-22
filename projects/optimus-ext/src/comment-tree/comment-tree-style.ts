import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { commentTreeTokens } from './comment-tree-tokens';

/** The CSS of `ox-comment-tree`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-comment-tree { display: block; }
  .ox-comment-tree-list { margin: 0; padding: 0; list-style: none; }
  .ox-comment-tree-item { padding-top: dt('oxcommenttree.item.paddingTop'); }
  .ox-comment-tree-item-nested { margin-inline-start: dt('oxcommenttree.line.indent'); padding-inline-start: 0.75rem; border-inline-start: 2px solid dt('oxcommenttree.line.color'); }
  .ox-comment-tree-item-nested:hover { border-inline-start-color: dt('oxcommenttree.line.hoverColor'); }
  .ox-comment-tree-comment { border-radius: dt('oxcommenttree.borderRadius'); scroll-margin-top: 4rem; }
  .ox-comment-tree-comment-highlighted > .ox-comment-tree-body { padding: 0.25rem 0.5rem; border-radius: dt('oxcommenttree.borderRadius'); background: dt('oxcommenttree.highlight.background'); }
  .ox-comment-tree-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; min-height: 1.75rem; font-size: dt('oxcommenttree.head.fontSize'); }
  .ox-comment-tree-toggle { --p-button-icon-only-width: 1.5rem; }
  .ox-comment-tree-author { color: dt('oxcommenttree.author.color'); font-weight: 600; text-decoration: none; }
  a.ox-comment-tree-author:hover { text-decoration: underline; }
  .ox-comment-tree-muted { color: dt('oxcommenttree.muted.color'); }
  .ox-comment-tree-tag { padding: 0 0.3125rem; border-radius: dt('oxcommenttree.tag.borderRadius'); font-size: 0.625rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
  .ox-comment-tree-tag-primary { background: dt('oxcommenttree.tag.primary.background'); color: dt('oxcommenttree.tag.primary.color'); }
  .ox-comment-tree-tag-success { background: dt('oxcommenttree.tag.success.background'); color: dt('oxcommenttree.tag.success.color'); }
  .ox-comment-tree-tag-info { background: dt('oxcommenttree.tag.info.background'); color: dt('oxcommenttree.tag.info.color'); }
  .ox-comment-tree-tag-warn { background: dt('oxcommenttree.tag.warn.background'); color: dt('oxcommenttree.tag.warn.color'); }
  .ox-comment-tree-tag-danger { background: dt('oxcommenttree.tag.danger.background'); color: dt('oxcommenttree.tag.danger.color'); }
  .ox-comment-tree-tag-secondary { background: dt('oxcommenttree.tag.secondary.background'); color: dt('oxcommenttree.tag.secondary.color'); }
  .ox-comment-tree-body { padding-inline-start: 1.875rem; font-size: dt('oxcommenttree.body.fontSize'); overflow-wrap: anywhere; }
  .ox-comment-tree-text { margin: 0.25rem 0; white-space: pre-wrap; }
  .ox-comment-tree-text-muted { padding-inline-start: 0.625rem; border-inline-start: 2px dashed dt('oxcommenttree.line.color'); color: dt('oxcommenttree.muted.color'); }
  .ox-comment-tree-notice { margin: 0.25rem 0; color: dt('oxcommenttree.muted.color'); font-style: italic; }
  .ox-comment-tree-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.125rem 0.25rem; padding-inline-start: 1.75rem; font-size: dt('oxcommenttree.head.fontSize'); }
  .ox-comment-tree-link,
  .ox-comment-tree-continue { padding: 0 0.375rem; color: dt('oxcommenttree.muted.color'); font-weight: 600; text-decoration: none; }
  .ox-comment-tree-link:hover { color: dt('oxcommenttree.continue.color'); }
  .ox-comment-tree-link:focus-visible,
  .ox-comment-tree-continue:focus-visible,
  .ox-comment-tree-author:focus-visible { outline: 2px solid dt('oxcommenttree.focusRingColor'); outline-offset: 2px; }
  .ox-comment-tree-continue { display: inline-block; margin: 0.375rem 0 0 1.875rem; color: dt('oxcommenttree.continue.color'); font-size: 0.8125rem; }
  .ox-comment-tree-composer { display: flex; flex-direction: column; gap: 0.5rem; margin: 0.375rem 0 0.25rem 1.875rem; }
  .ox-comment-tree-composer-actions { display: flex; gap: 0.5rem; }
  .ox-comment-tree-empty { margin: 0; padding: 1rem 0; color: dt('oxcommenttree.muted.color'); }
`;

const classes = {
  root: 'ox-comment-tree p-component',
  list: 'ox-comment-tree-list',
  item: ({ nested }: { nested?: boolean }) => ['ox-comment-tree-item', { 'ox-comment-tree-item-nested': nested }],
  comment: ({ highlighted }: { highlighted?: boolean }) => ['ox-comment-tree-comment', { 'ox-comment-tree-comment-highlighted': highlighted }],
  head: 'ox-comment-tree-head',
  toggle: 'ox-comment-tree-toggle',
  author: 'ox-comment-tree-author',
  muted: 'ox-comment-tree-muted',
  tag: ({ tone }: { tone: string }) => ['ox-comment-tree-tag', `ox-comment-tree-tag-${tone}`],
  time: 'ox-comment-tree-time ox-comment-tree-muted',
  body: 'ox-comment-tree-body',
  text: ({ muted }: { muted?: boolean }) => ['ox-comment-tree-text', { 'ox-comment-tree-text-muted': muted }],
  notice: 'ox-comment-tree-notice',
  actions: 'ox-comment-tree-actions',
  reply: 'ox-comment-tree-reply',
  link: 'ox-comment-tree-link',
  continue: 'ox-comment-tree-continue',
  composer: 'ox-comment-tree-composer',
  composerInput: 'ox-comment-tree-composer-input',
  composerActions: 'ox-comment-tree-composer-actions',
  empty: 'ox-comment-tree-empty',
};

@Injectable()
export class CommentTreeStyle extends OxStyle {
  override name = 'oxcommenttree';
  override tokens = commentTreeTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CommentTreeClasses {
  root = 'ox-comment-tree',
  list = 'ox-comment-tree-list',
  item = 'ox-comment-tree-item',
  comment = 'ox-comment-tree-comment',
  head = 'ox-comment-tree-head',
  toggle = 'ox-comment-tree-toggle',
  author = 'ox-comment-tree-author',
  muted = 'ox-comment-tree-muted',
  tag = 'ox-comment-tree-tag',
  time = 'ox-comment-tree-time',
  body = 'ox-comment-tree-body',
  text = 'ox-comment-tree-text',
  notice = 'ox-comment-tree-notice',
  actions = 'ox-comment-tree-actions',
  reply = 'ox-comment-tree-reply',
  link = 'ox-comment-tree-link',
  continue = 'ox-comment-tree-continue',
  composer = 'ox-comment-tree-composer',
  composerInput = 'ox-comment-tree-composer-input',
  composerActions = 'ox-comment-tree-composer-actions',
  empty = 'ox-comment-tree-empty',
}
