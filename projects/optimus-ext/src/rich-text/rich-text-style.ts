import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { richTextTokens } from './rich-text-tokens';

/** The CSS of `ox-rich-text`, its toolbar and its view, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-rich-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border: 1px solid dt('oxrichtext.border.color');
    border-radius: dt('oxrichtext.border.radius');
    background: dt('oxrichtext.background');
    color: dt('oxrichtext.color');
    transition: border-color dt('oxrichtext.transition.duration'), background dt('oxrichtext.transition.duration');
  }
  .ox-rich-text:hover { border-color: dt('oxrichtext.hover.border.color'); }
  .ox-rich-text:has(.ProseMirror-focused) { border-color: dt('oxrichtext.focus.border.color'); }
  .ox-rich-text-invalid { border-color: dt('oxrichtext.invalid.border.color'); }
  .ox-rich-text-disabled { background: dt('oxrichtext.disabled.background'); }
  .ox-rich-text-bare, .ox-rich-text-bare:hover, .ox-rich-text-bare:has(.ProseMirror-focused) { border: 0 none; border-radius: 0; background: transparent; }
  .ox-rich-text-field { display: flex; flex: 1 1 auto; flex-direction: column; min-height: dt('oxrichtext.field.min.height'); max-height: dt('oxrichtext.field.max.height'); overflow-y: auto; cursor: text; }
  .ox-rich-text-line .ox-rich-text-field { min-height: 0; }
  .ox-rich-text-field > .ProseMirror { box-sizing: border-box; flex: 1 0 auto; padding: dt('oxrichtext.field.padding'); outline: 0 none; }
  .ox-rich-text-line .ox-rich-text-field > .ProseMirror { padding-block: 0.375rem; }
  .ox-rich-text-content .is-editor-empty:first-child::before { float: inline-start; height: 0; color: dt('oxrichtext.field.placeholder.color'); content: attr(data-placeholder); pointer-events: none; }
  .ox-rich-text-content { line-height: dt('oxrichtext.content.line.height'); overflow-wrap: anywhere; }
  .ox-rich-text-content.ProseMirror { white-space: pre-wrap; }
  .ox-rich-text-content :where(p, ul, ol, pre, blockquote, h1, h2, h3, hr, img) { margin: 0; }
  .ox-rich-text-content > * + *, .ox-rich-text-content blockquote > * + * { margin-block-start: dt('oxrichtext.content.gap'); }
  .ox-rich-text-content > p + p { margin-block-start: calc(dt('oxrichtext.content.gap') / 2); }
  .ox-rich-text-content p:empty::before { content: '\\200b'; }
  .ox-rich-text-content h1 { font-size: 1.5rem; font-weight: 600; line-height: 1.3; }
  .ox-rich-text-content h2 { font-size: 1.25rem; font-weight: 600; line-height: 1.35; }
  .ox-rich-text-content h3 { font-size: 1.0625rem; font-weight: 600; line-height: 1.4; }
  .ox-rich-text-content :is(ul, ol) { padding-inline-start: 1.5rem; }
  .ox-rich-text-content ul { list-style: disc; }
  .ox-rich-text-content ol { list-style: decimal; }
  .ox-rich-text-content li + li { margin-block-start: 0.25rem; }
  .ox-rich-text-content a { color: dt('oxrichtext.content.link.color'); text-decoration: underline; text-underline-offset: 0.15em; }
  .ox-rich-text-content blockquote { padding-inline-start: 1rem; border-inline-start: 3px solid dt('oxrichtext.content.quote.border.color'); color: dt('oxrichtext.content.quote.color'); }
  .ox-rich-text-content code { padding: 0.125em 0.375em; border-radius: dt('oxrichtext.content.code.border.radius'); background: dt('oxrichtext.content.code.background'); font-size: dt('oxrichtext.content.code.font.size'); }
  .ox-rich-text-content pre { padding: 0.75rem 1rem; border-radius: dt('oxrichtext.content.image.border.radius'); background: dt('oxrichtext.content.code.background'); overflow-x: auto; white-space: pre; overflow-wrap: normal; }
  .ox-rich-text-content pre code { padding: 0; background: none; }
  .ox-rich-text-content hr { border: 0 none; border-top: 1px solid dt('oxrichtext.content.rule.color'); }
  .ox-rich-text-content img { display: block; max-width: 100%; height: auto; border-radius: dt('oxrichtext.content.image.border.radius'); }
  .ox-rich-text-content .ProseMirror-selectednode:is(img, hr) { outline: 2px solid dt('oxrichtext.focus.border.color'); outline-offset: 2px; }
  .ox-rich-text-mention { padding: 0.0625rem 0.25rem; border-radius: dt('oxrichtext.mention.border.radius'); background: dt('oxrichtext.mention.background'); color: dt('oxrichtext.mention.color'); font-weight: 500; }
  .ox-rich-text-mention[role='link'] { cursor: pointer; }
  .ox-rich-text-mention[role='link']:hover { text-decoration: underline; }
  .ox-rich-text-content .ox-rich-text-tasks { padding: 0; list-style: none; }
  .ox-rich-text-tasks > li { position: relative; padding-inline-start: 1.75rem; }
  .ox-rich-text-tasks > li > label { position: absolute; inset-inline-start: 0; top: 0.2rem; }
  .ox-rich-text-tasks > li > label input { display: block; width: dt('oxrichtext.task.size'); height: dt('oxrichtext.task.size'); margin: 0; accent-color: dt('oxrichtext.task.checked.background'); cursor: pointer; }
  /* In the view a task has no field: its box is drawn. */
  .ox-rich-text-view .ox-rich-text-tasks > li::before { position: absolute; inset-inline-start: 0; top: 0.2rem; box-sizing: border-box; width: dt('oxrichtext.task.size'); height: dt('oxrichtext.task.size'); border: 1px solid dt('oxrichtext.task.border.color'); border-radius: dt('oxrichtext.task.border.radius'); content: ''; }
  .ox-rich-text-view .ox-rich-text-tasks > .ox-rich-text-done::before { border-color: dt('oxrichtext.task.checked.background'); background: dt('oxrichtext.task.checked.background'); }
  .ox-rich-text-view .ox-rich-text-tasks > .ox-rich-text-done::after { position: absolute; inset-inline-start: 0.375rem; top: 0.3125rem; width: 0.25rem; height: 0.5rem; border: solid dt('oxrichtext.task.checked.color'); border-width: 0 2px 2px 0; content: ''; transform: rotate(45deg); }
  .ox-rich-text-box { position: absolute; inset-inline-start: 0; top: 0.2rem; z-index: 1; width: dt('oxrichtext.task.size'); height: dt('oxrichtext.task.size'); border-radius: dt('oxrichtext.task.border.radius'); outline-color: transparent; cursor: pointer; }
  .ox-rich-text-box:focus-visible {
    box-shadow: dt('oxrichtext.toolbar.item.focus.ring.shadow');
    outline: dt('oxrichtext.toolbar.item.focus.ring.width') dt('oxrichtext.toolbar.item.focus.ring.style') dt('oxrichtext.toolbar.item.focus.ring.color');
    outline-offset: 1px;
  }
  .ox-rich-text-view { display: block; }
  .ox-rich-text-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: dt('oxrichtext.toolbar.gap'); padding: dt('oxrichtext.toolbar.padding'); }
  .ox-rich-text > .ox-rich-text-toolbar:first-child { border-bottom: 1px solid dt('oxrichtext.toolbar.border.color'); }
  .ox-rich-text-tool {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    min-width: dt('oxrichtext.toolbar.item.size');
    height: dt('oxrichtext.toolbar.item.size');
    padding: 0;
    border: 0 none;
    border-radius: dt('oxrichtext.toolbar.item.border.radius');
    background: transparent;
    color: dt('oxrichtext.toolbar.item.color');
    font: inherit;
    font-size: 0.875rem;
    outline-color: transparent;
    cursor: pointer;
    transition: background dt('oxrichtext.transition.duration'), color dt('oxrichtext.transition.duration');
  }
  .ox-rich-text-tool svg { width: 1.125rem; height: 1.125rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .ox-rich-text-tool .pi { font-size: 0.75rem; }
  .ox-rich-text-tool-style { min-width: 7.5rem; padding-inline: 0.625rem; justify-content: space-between; }
  .ox-rich-text-tool:hover:not(:disabled) { background: dt('oxrichtext.toolbar.item.hover.background'); color: dt('oxrichtext.toolbar.item.hover.color'); }
  .ox-rich-text-tool.ox-rich-text-tool-active { background: dt('oxrichtext.toolbar.item.active.background'); color: dt('oxrichtext.toolbar.item.active.color'); }
  .ox-rich-text-tool:disabled { opacity: 0.5; cursor: default; }
  .ox-rich-text-tool:focus-visible {
    box-shadow: dt('oxrichtext.toolbar.item.focus.ring.shadow');
    outline: dt('oxrichtext.toolbar.item.focus.ring.width') dt('oxrichtext.toolbar.item.focus.ring.style') dt('oxrichtext.toolbar.item.focus.ring.color');
    outline-offset: dt('oxrichtext.toolbar.item.focus.ring.offset');
  }
  .ox-rich-text-separator { flex: none; width: 1px; height: 1.25rem; margin-inline: 0.25rem; background: dt('oxrichtext.toolbar.border.color'); }
  .ox-rich-text-link { display: flex; align-items: center; gap: 0.5rem; max-width: calc(100vw - 3rem); }
  .ox-rich-text-link input { flex: 1; min-width: 0; width: 18rem; }
  .ox-rich-text-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  /* The list is in the CDK overlay layer, under the page's body. */
  .ox-rich-text-list {
    display: flex;
    flex-direction: column;
    gap: dt('oxrichtext.overlay.gap');
    box-sizing: border-box;
    width: min(dt('oxrichtext.overlay.width'), calc(100vw - 1rem));
    max-height: dt('oxrichtext.overlay.max.height');
    margin: 0;
    overflow-y: auto;
    padding: dt('oxrichtext.overlay.padding');
    border: 1px solid dt('oxrichtext.overlay.border.color');
    border-radius: dt('oxrichtext.overlay.border.radius');
    background: dt('oxrichtext.overlay.background');
    color: dt('oxrichtext.overlay.color');
    box-shadow: dt('oxrichtext.overlay.shadow');
    list-style: none;
  }
  .ox-rich-text-option { display: flex; align-items: center; gap: 0.5rem; padding: dt('oxrichtext.option.padding'); border-radius: dt('oxrichtext.option.border.radius'); color: dt('oxrichtext.option.color'); cursor: pointer; }
  .ox-rich-text-option-active { background: dt('oxrichtext.option.focus.background'); color: dt('oxrichtext.option.focus.color'); }
  .ox-rich-text-option-group { padding: dt('oxrichtext.option.group.padding'); color: dt('oxrichtext.option.group.color'); font-size: 0.875rem; font-weight: 600; }
  .ox-rich-text-option-icon { flex: none; width: 1.25rem; color: dt('oxrichtext.option.icon.color'); text-align: center; }
  .ox-rich-text-option-label { flex: 0 0 auto; max-width: 70%; overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
  .ox-rich-text-option-description { flex: 0 1 auto; min-width: 0; overflow: hidden; color: dt('oxrichtext.option.description.color'); font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { .ox-rich-text, .ox-rich-text-tool { transition: none; } }
`;

const classes = {
  root: ({ instance }: { instance: { bare(): boolean; singleLine(): boolean; invalid(): boolean; $disabled(): boolean } }) => [
    'ox-rich-text p-component',
    { 'ox-rich-text-bare': instance.bare(), 'ox-rich-text-line': instance.singleLine(), 'ox-rich-text-invalid': instance.invalid(), 'ox-rich-text-disabled': instance.$disabled() },
  ],
  field: 'ox-rich-text-field',
  list: 'ox-rich-text-list',
  option: ({ active }: { active: boolean }) => ['ox-rich-text-option', { 'ox-rich-text-option-active': active }],
  optionGroup: 'ox-rich-text-option-group',
  optionIcon: ({ icon }: { icon: string }) => ['ox-rich-text-option-icon', icon],
  optionLabel: 'ox-rich-text-option-label',
  optionDescription: 'ox-rich-text-option-description',
  toolbar: 'ox-rich-text-toolbar p-component',
  tool: ({ active, wide }: { active?: boolean; wide?: boolean }) => ['ox-rich-text-tool', { 'ox-rich-text-tool-active': active, 'ox-rich-text-tool-style': wide }],
  separator: 'ox-rich-text-separator',
  link: 'ox-rich-text-link',
  view: 'ox-rich-text-view ox-rich-text-content p-component',
  status: 'ox-rich-text-hidden',
};

@Injectable()
export class RichTextStyle extends OxStyle {
  override name = 'oxrichtext';
  override tokens = richTextTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum RichTextClasses {
  root = 'ox-rich-text',
  field = 'ox-rich-text-field',
  content = 'ox-rich-text-content',
  mention = 'ox-rich-text-mention',
  list = 'ox-rich-text-list',
  option = 'ox-rich-text-option',
  optionGroup = 'ox-rich-text-option-group',
  optionIcon = 'ox-rich-text-option-icon',
  optionLabel = 'ox-rich-text-option-label',
  optionDescription = 'ox-rich-text-option-description',
  toolbar = 'ox-rich-text-toolbar',
  tool = 'ox-rich-text-tool',
  separator = 'ox-rich-text-separator',
  link = 'ox-rich-text-link',
  view = 'ox-rich-text-view',
  box = 'ox-rich-text-box',
}
