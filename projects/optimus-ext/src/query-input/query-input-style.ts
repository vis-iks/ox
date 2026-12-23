import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { queryInputTokens } from './query-input-tokens';

/** The CSS of `ox-query-input`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-query-input { display: block; position: relative; min-width: 0; }
  /* The field of p-autocomplete with several values: its padding, its chips and its focus. */
  .ox-query-input-box {
    display: flex;
    align-items: flex-start;
    box-sizing: border-box;
    border: 1px solid dt('oxqueryinput.border.color');
    border-radius: dt('oxqueryinput.border.radius');
    background: dt('oxqueryinput.background');
    box-shadow: dt('oxqueryinput.shadow');
    color: dt('oxqueryinput.color');
    outline-color: transparent;
    transition: border-color dt('oxqueryinput.transition.duration'), outline-color dt('oxqueryinput.transition.duration'), box-shadow dt('oxqueryinput.transition.duration');
    cursor: text;
  }
  .ox-query-input-box:hover { border-color: dt('oxqueryinput.hover.border.color'); }
  .ox-query-input-box.ox-query-input-focused {
    border-color: dt('oxqueryinput.focus.border.color');
    box-shadow: dt('oxqueryinput.focus.ring.shadow');
    outline: dt('oxqueryinput.focus.ring.width') dt('oxqueryinput.focus.ring.style') dt('oxqueryinput.focus.ring.color');
    outline-offset: dt('oxqueryinput.focus.ring.offset');
  }
  /* The icon and the clear button stay on the first line, however many lines of chips there are. */
  .ox-query-input-icon,
  .ox-query-input-clear {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: calc(1lh + 1.75 * dt('oxqueryinput.padding.y'));
    color: dt('oxqueryinput.icon.color');
  }
  .ox-query-input-icon { padding-inline-start: dt('oxqueryinput.padding.x'); }
  .ox-query-input-icon svg,
  .ox-query-input-clear svg { width: dt('oxqueryinput.icon.size'); height: dt('oxqueryinput.icon.size'); }
  .ox-query-input-content {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    gap: calc(dt('oxqueryinput.padding.y') / 2);
    min-width: 0;
    padding: calc(dt('oxqueryinput.padding.y') / 2) dt('oxqueryinput.padding.y');
  }
  .ox-query-input-chips { display: contents; margin: 0; padding: 0; list-style: none; }
  .ox-query-input-chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    border-radius: dt('oxqueryinput.chip.border.radius');
    background: dt('oxqueryinput.chip.background');
    color: dt('oxqueryinput.chip.color');
  }
  .ox-query-input-chip-negated { background: dt('oxqueryinput.negated.background'); color: dt('oxqueryinput.negated.color'); }
  .ox-query-input-chip-unknown { background: dt('oxqueryinput.unknown.background'); color: dt('oxqueryinput.unknown.color'); }
  .ox-query-input-warning { display: inline-flex; padding-inline-start: dt('oxqueryinput.chip.padding.x'); }
  .ox-query-input-warning svg { width: dt('oxqueryinput.icon.size'); height: dt('oxqueryinput.icon.size'); }
  .ox-query-input-chip-text,
  .ox-query-input-remove,
  .ox-query-input-clear { border: 0; background: transparent; outline-color: transparent; cursor: pointer; }
  .ox-query-input-chip-text {
    overflow: hidden;
    padding: calc(dt('oxqueryinput.padding.y') * 0.375) 0 calc(dt('oxqueryinput.padding.y') * 0.375) dt('oxqueryinput.chip.padding.x');
    border-radius: inherit;
    color: inherit;
    font: inherit;
    text-overflow: ellipsis;
    white-space: pre;
  }
  .ox-query-input-warning + .ox-query-input-chip-text { padding-inline-start: 0.375rem; }
  .ox-query-input-chip-field,
  .ox-query-input-chip-operator { opacity: dt('oxqueryinput.chip.field.opacity'); }
  .ox-query-input-remove {
    display: inline-flex;
    flex: none;
    align-items: center;
    align-self: stretch;
    padding: 0 0.5rem;
    border-radius: inherit;
    color: inherit;
    opacity: dt('oxqueryinput.chip.field.opacity');
  }
  .ox-query-input-remove:hover,
  .ox-query-input-remove:focus-visible { opacity: 1; }
  .ox-query-input-remove svg { width: dt('oxqueryinput.chip.remove.size'); height: dt('oxqueryinput.chip.remove.size'); }
  .ox-query-input-chip-text:focus-visible,
  .ox-query-input-remove:focus-visible,
  .ox-query-input-clear:focus-visible {
    box-shadow: dt('oxqueryinput.button.focus.ring.shadow');
    outline: dt('oxqueryinput.button.focus.ring.width') dt('oxqueryinput.button.focus.ring.style') dt('oxqueryinput.button.focus.ring.color');
    outline-offset: -1px;
  }
  .ox-query-input-field {
    /* As wide as what is typed, so an empty field does not take a line of its own after the last chip. */
    field-sizing: content;
    flex: 1 1 auto;
    width: auto;
    min-width: 1rem;
    max-width: 100%;
    margin: 0;
    padding: calc(dt('oxqueryinput.padding.y') * 0.375) 0;
    border: 0;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-overflow: ellipsis;
  }
  .ox-query-input-field::placeholder { color: dt('oxqueryinput.placeholder.color'); opacity: 1; }
  /* The font as well: the height is a line of the field's text, and a button has a smaller font of its own. */
  .ox-query-input-clear { width: dt('oxqueryinput.clear.width'); padding: 0; font: inherit; border-radius: dt('oxqueryinput.border.radius'); }
  .ox-query-input-clear:hover { color: dt('oxqueryinput.color'); }
  /* The overlay of p-select. In a CDK overlay on the page's body: the overlay pane places it, it scrolls when long. */
  .ox-query-input-list {
    display: flex;
    flex-direction: column;
    gap: dt('oxqueryinput.list.gap');
    box-sizing: border-box;
    width: 100%;
    max-height: dt('oxqueryinput.list.max.height');
    margin: 0;
    padding: dt('oxqueryinput.list.padding');
    overflow-y: auto;
    border: 1px solid dt('oxqueryinput.list.border.color');
    border-radius: dt('oxqueryinput.list.border.radius');
    background: dt('oxqueryinput.list.background');
    box-shadow: dt('oxqueryinput.list.shadow');
    color: dt('oxqueryinput.list.color');
    list-style: none;
  }
  .ox-query-input-option {
    display: flex;
    flex: none;
    align-items: baseline;
    justify-content: space-between;
    gap: 1.5rem;
    padding: dt('oxqueryinput.option.padding');
    border-radius: dt('oxqueryinput.option.border.radius');
    cursor: pointer;
  }
  .ox-query-input-option:hover,
  .ox-query-input-option-active { background: dt('oxqueryinput.option.focus.background'); color: dt('oxqueryinput.option.focus.color'); }
  .ox-query-input-option-detail { color: dt('oxqueryinput.detail.color'); font-size: dt('oxqueryinput.detail.font.size'); }
`;

const classes = {
  root: 'ox-query-input p-component',
  box: ({ focused }: { focused: boolean }) => ['ox-query-input-box', { 'ox-query-input-focused': focused }],
  icon: 'ox-query-input-icon',
  content: 'ox-query-input-content',
  chips: 'ox-query-input-chips',
  chip: ({ chip }: { chip: { negated: boolean; group: boolean; unknown: readonly string[] } }) => [
    'ox-query-input-chip',
    { 'ox-query-input-chip-negated': chip.negated, 'ox-query-input-chip-group': chip.group, 'ox-query-input-chip-unknown': chip.unknown.length > 0 },
  ],
  warning: 'ox-query-input-warning',
  chipText: 'ox-query-input-chip-text',
  chipPart: ({ kind }: { kind: 'field' | 'operator' | 'value' }) => `ox-query-input-chip-${kind}`,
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
  content = 'ox-query-input-content',
  chips = 'ox-query-input-chips',
  chip = 'ox-query-input-chip',
  warning = 'ox-query-input-warning',
  chipText = 'ox-query-input-chip-text',
  chipField = 'ox-query-input-chip-field',
  chipOperator = 'ox-query-input-chip-operator',
  chipValue = 'ox-query-input-chip-value',
  remove = 'ox-query-input-remove',
  field = 'ox-query-input-field',
  clear = 'ox-query-input-clear',
  list = 'ox-query-input-list',
  option = 'ox-query-input-option',
  optionLabel = 'ox-query-input-option-label',
  optionDetail = 'ox-query-input-option-detail',
}
