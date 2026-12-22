import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { queryInputTokens } from './query-input-tokens';

/** The CSS of `ox-query-input`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-query-input { display: block; position: relative; min-width: 0; }
  .ox-query-input-box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxqueryinput.root.gap');
    box-sizing: border-box;
    min-height: dt('oxqueryinput.root.minHeight');
    padding: dt('oxqueryinput.root.padding');
    border: 1px solid dt('oxqueryinput.root.borderColor');
    border-radius: dt('oxqueryinput.root.borderRadius');
    background: dt('oxqueryinput.root.background');
    cursor: text;
  }
  .ox-query-input-focused { border-color: dt('oxqueryinput.root.focusBorderColor'); outline: 2px solid dt('oxqueryinput.root.focusRingColor'); outline-offset: -1px; }
  .ox-query-input-icon { color: dt('oxqueryinput.icon.color'); font-size: dt('oxqueryinput.icon.fontSize'); }
  .ox-query-input-chips { display: contents; margin: 0; padding: 0; list-style: none; }
  .ox-query-input-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.125rem;
    max-width: 100%;
    padding-inline-start: 0.5rem;
    border: 1px solid transparent;
    border-radius: dt('oxqueryinput.chip.borderRadius');
    background: dt('oxqueryinput.chip.background');
    color: dt('oxqueryinput.chip.color');
    font-family: dt('oxqueryinput.chip.fontFamily');
    font-size: dt('oxqueryinput.chip.fontSize');
  }
  .ox-query-input-chip-negated { border-color: dt('oxqueryinput.chip.negatedBorderColor'); background: dt('oxqueryinput.chip.negatedBackground'); }
  .ox-query-input-chip-group { border-color: dt('oxqueryinput.chip.groupBorderColor'); }
  .ox-query-input-chip-unknown { border-style: dashed; border-color: dt('oxqueryinput.chip.unknownBorderColor'); }
  .ox-query-input-warning { color: dt('oxqueryinput.chip.unknownColor'); font-size: 0.6875rem; }
  .ox-query-input-chip-text,
  .ox-query-input-remove,
  .ox-query-input-clear { border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
  .ox-query-input-chip-text:focus-visible,
  .ox-query-input-remove:focus-visible,
  .ox-query-input-clear:focus-visible { outline: 2px solid dt('oxqueryinput.root.focusRingColor'); outline-offset: 1px; }
  .ox-query-input-chip-text { overflow: hidden; padding: 0.125rem 0; text-overflow: ellipsis; white-space: nowrap; }
  .ox-query-input-remove { display: inline-grid; place-items: center; width: 1.25rem; height: 1.25rem; padding: 0; border-radius: 50%; font-size: 0.625rem; }
  .ox-query-input-remove:hover { background: dt('oxqueryinput.option.focusBackground'); }
  .ox-query-input-field {
    flex: 1 1 8rem;
    min-width: 6rem;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: dt('oxqueryinput.root.color');
    font: inherit;
    font-size: dt('oxqueryinput.root.fontSize');
    line-height: normal;
  }
  .ox-query-input-field::placeholder { color: dt('oxqueryinput.root.placeholderColor'); }
  .ox-query-input-clear { margin-inline-start: auto; padding: 0.125rem; color: dt('oxqueryinput.icon.color'); }
  .ox-query-input-clear:hover { color: dt('oxqueryinput.root.color'); }
  /* In a CDK overlay on the page's body: the overlay pane places it, it scrolls when long. */
  .ox-query-input-list {
    box-sizing: border-box;
    max-height: dt('oxqueryinput.list.maxHeight');
    margin: 0;
    padding: dt('oxqueryinput.list.padding');
    overflow-y: auto;
    border: 1px solid dt('oxqueryinput.list.borderColor');
    border-radius: dt('oxqueryinput.list.borderRadius');
    background: dt('oxqueryinput.list.background');
    box-shadow: dt('oxqueryinput.list.shadow');
    list-style: none;
  }
  .ox-query-input-option { display: flex; justify-content: space-between; gap: 1rem; padding: dt('oxqueryinput.option.padding'); border-radius: 4px; font-size: dt('oxqueryinput.option.fontSize'); cursor: pointer; }
  .ox-query-input-option:hover,
  .ox-query-input-option-active { background: dt('oxqueryinput.option.focusBackground'); }
  .ox-query-input-option-active { box-shadow: inset 2px 0 0 dt('oxqueryinput.option.activeColor'); }
  .ox-query-input-option-label { font-family: dt('oxqueryinput.chip.fontFamily'); }
  .ox-query-input-option-value { font-family: inherit; }
  .ox-query-input-option-detail { color: dt('oxqueryinput.detail.color'); }
`;

const classes = {
  root: 'ox-query-input p-component',
  box: ({ focused }: { focused: boolean }) => ['ox-query-input-box', { 'ox-query-input-focused': focused }],
  icon: 'ox-query-input-icon',
  chips: 'ox-query-input-chips',
  chip: ({ chip }: { chip: { negated: boolean; group: boolean; unknown: readonly string[] } }) => [
    'ox-query-input-chip',
    { 'ox-query-input-chip-negated': chip.negated, 'ox-query-input-chip-group': chip.group, 'ox-query-input-chip-unknown': chip.unknown.length > 0 },
  ],
  warning: 'ox-query-input-warning',
  chipText: 'ox-query-input-chip-text',
  remove: 'ox-query-input-remove',
  field: 'ox-query-input-field',
  clear: 'ox-query-input-clear',
  list: 'ox-query-input-list',
  option: ({ active }: { active: boolean }) => ['ox-query-input-option', { 'ox-query-input-option-active': active }],
  optionLabel: ({ complete }: { complete: boolean }) => ['ox-query-input-option-label', { 'ox-query-input-option-value': complete }],
  optionDetail: 'ox-query-input-option-detail',
};

@Injectable()
export class QueryInputStyle extends OxStyle {
  override name = 'oxqueryinput';
  override tokens = queryInputTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum QueryInputClasses {
  root = 'ox-query-input',
  box = 'ox-query-input-box',
  icon = 'ox-query-input-icon',
  chips = 'ox-query-input-chips',
  chip = 'ox-query-input-chip',
  warning = 'ox-query-input-warning',
  chipText = 'ox-query-input-chip-text',
  remove = 'ox-query-input-remove',
  field = 'ox-query-input-field',
  clear = 'ox-query-input-clear',
  list = 'ox-query-input-list',
  option = 'ox-query-input-option',
  optionLabel = 'ox-query-input-option-label',
  optionDetail = 'ox-query-input-option-detail',
}
