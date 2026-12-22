import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { matchPairsTokens } from './match-pairs-tokens';

/** The CSS of `ox-match-pairs`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-match-pairs {
    display: block;
    min-width: 0;
    container-type: inline-size;
  }
  .ox-match-pairs-board {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: dt('oxmatchpairs.root.gap');
  }
  .ox-match-pairs-column {
    display: flex;
    flex-direction: column;
    gap: dt('oxmatchpairs.root.column.gap');
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ox-match-pairs-item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: dt('oxmatchpairs.item.gap');
    box-sizing: border-box;
    width: 100%;
    min-height: dt('oxmatchpairs.item.min.height');
    padding: dt('oxmatchpairs.item.padding');
    border: 1px solid dt('oxmatchpairs.item.border.color');
    border-bottom-width: 3px;
    border-radius: dt('oxmatchpairs.item.border.radius');
    background: dt('oxmatchpairs.item.background');
    color: dt('oxmatchpairs.item.color');
    font: inherit;
    font-size: dt('oxmatchpairs.item.font.size');
    text-align: center;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 0.15s, border-color 0.15s, opacity 0.3s;
  }
  .ox-match-pairs-item:hover:not(:disabled) {
    background: dt('oxmatchpairs.item.hover.background');
  }
  .ox-match-pairs-item:focus-visible {
    outline: dt('focus.ring.width') dt('focus.ring.style') dt('focus.ring.color');
    outline-offset: 2px;
  }
  .ox-match-pairs-key {
    min-width: 1.25rem;
    color: dt('oxmatchpairs.key.color');
    font-size: dt('oxmatchpairs.key.font.size');
    font-variant-numeric: tabular-nums;
    text-align: left;
  }
  .ox-match-pairs-text {
    overflow-wrap: break-word;
    hyphens: auto;
  }
  .ox-match-pairs-item::after {
    content: '';
    min-width: 1.25rem;
  }
  .ox-match-pairs-item-selected {
    border-color: dt('oxmatchpairs.selected.border.color');
    background: dt('oxmatchpairs.selected.background');
    color: dt('oxmatchpairs.selected.color');
  }
  .ox-match-pairs-item-danger {
    border-color: dt('oxmatchpairs.danger.border.color');
    background: dt('oxmatchpairs.danger.background');
    animation: ox-match-pairs-shake 0.3s;
  }
  .ox-match-pairs-item-success {
    border-color: dt('oxmatchpairs.success.border.color');
    border-bottom-width: 1px;
    background: dt('oxmatchpairs.success.background');
    color: dt('oxmatchpairs.matched.color');
    cursor: default;
    opacity: dt('oxmatchpairs.matched.opacity');
  }
  .ox-match-pairs-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  /* A narrow container: less padding and no counterweight, so a word keeps its line. */
  @container (max-width: 26rem) {
    .ox-match-pairs-board { gap: dt('oxmatchpairs.root.column.gap'); }
    .ox-match-pairs-item {
      gap: 0.25rem;
      padding: 0.375rem 0.5rem;
    }
    .ox-match-pairs-item::after { min-width: 0; }
  }
  @keyframes ox-match-pairs-shake {
    25% { transform: translateX(-3px); }
    75% { transform: translateX(3px); }
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-match-pairs-item { transition: none; }
    .ox-match-pairs-item-danger { animation: none; }
  }
`;

const classes = {
  root: 'ox-match-pairs p-component',
  board: 'ox-match-pairs-board',
  column: 'ox-match-pairs-column',
  item: 'ox-match-pairs-item',
  key: 'ox-match-pairs-key',
  text: 'ox-match-pairs-text',
  matched: 'ox-match-pairs-hidden',
  status: 'ox-match-pairs-hidden',
};

@Injectable()
export class MatchPairsStyle extends OxStyle {
  override name = 'oxmatchpairs';
  override tokens = matchPairsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MatchPairsClasses {
  root = 'ox-match-pairs',
  board = 'ox-match-pairs-board',
  column = 'ox-match-pairs-column',
  item = 'ox-match-pairs-item',
  itemSelected = 'ox-match-pairs-item-selected',
  itemSuccess = 'ox-match-pairs-item-success',
  itemDanger = 'ox-match-pairs-item-danger',
  key = 'ox-match-pairs-key',
  text = 'ox-match-pairs-text',
  hidden = 'ox-match-pairs-hidden',
}
