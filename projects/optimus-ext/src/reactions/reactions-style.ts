import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { reactionsTokens } from './reactions-tokens';

/** The CSS of `ox-reactions` and `ox-reaction-picker`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-reactions { display: flex; flex-wrap: wrap; gap: dt('oxreactions.gap'); }
  .ox-reactions:empty { display: none; }
  .ox-reactions-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    box-sizing: border-box;
    height: dt('oxreactions.chip.height');
    padding: dt('oxreactions.chip.padding');
    border: 1px solid dt('oxreactions.chip.border.color');
    border-radius: dt('oxreactions.chip.border.radius');
    background: dt('oxreactions.chip.background');
    color: dt('oxreactions.chip.color');
    font: inherit;
    font-size: dt('oxreactions.chip.font.size');
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background dt('oxreactions.transition.duration'), border-color dt('oxreactions.transition.duration');
  }
  .ox-reactions-chip:hover:not(:disabled) { background: dt('oxreactions.chip.hover.background'); }
  .ox-reactions-chip:disabled { cursor: default; }
  .ox-reactions-chip-mine,
  .ox-reactions-chip-mine:hover:not(:disabled) { border-color: dt('oxreactions.chip.selected.border.color'); background: dt('oxreactions.chip.selected.background'); color: dt('oxreactions.chip.selected.color'); }
  .ox-reaction-picker { display: inline-flex; }
  .ox-reaction-picker-options { display: flex; flex-wrap: wrap; gap: 0.125rem; }
  .ox-reaction-picker-option { width: dt('oxreactions.option.size'); height: dt('oxreactions.option.size'); padding: 0; border: 0 none; border-radius: 50%; background: none; font-size: dt('oxreactions.option.font.size'); cursor: pointer; }
  .ox-reaction-picker-option:hover { background: dt('oxreactions.option.hover.background'); }
  .ox-reaction-picker-option-mine { background: dt('oxreactions.option.selected.background'); }
  .ox-reactions-chip,
  .ox-reaction-picker-option { outline-color: transparent; }
  .ox-reactions-chip:focus-visible,
  .ox-reaction-picker-option:focus-visible {
    box-shadow: dt('oxreactions.focus.ring.shadow');
    outline: dt('oxreactions.focus.ring.width') dt('oxreactions.focus.ring.style') dt('oxreactions.focus.ring.color');
    outline-offset: dt('oxreactions.focus.ring.offset');
  }
  @media (prefers-reduced-motion: reduce) { .ox-reactions-chip { transition: none; } }
`;

const classes = {
  root: 'ox-reactions p-component',
  chip: ({ mine }: { mine: boolean }) => ['ox-reactions-chip', { 'ox-reactions-chip-mine': mine }],
  count: 'ox-reactions-count',
  picker: 'ox-reaction-picker p-component',
  button: 'ox-reaction-picker-button',
  options: 'ox-reaction-picker-options',
  option: ({ mine }: { mine: boolean }) => ['ox-reaction-picker-option', { 'ox-reaction-picker-option-mine': mine }],
};

@Injectable()
export class ReactionsStyle extends OxStyle {
  override name = 'oxreactions';
  override tokens = reactionsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ReactionsClasses {
  root = 'ox-reactions',
  chip = 'ox-reactions-chip',
  count = 'ox-reactions-count',
  picker = 'ox-reaction-picker',
  button = 'ox-reaction-picker-button',
  options = 'ox-reaction-picker-options',
  option = 'ox-reaction-picker-option',
}
