import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { wordBankTokens } from './word-bank-tokens';

/** The CSS of `ox-word-bank`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-word-bank {
    display: flex;
    flex-direction: column;
    gap: dt('oxwordbank.root.gap');
    min-width: 0;
  }
  .ox-word-bank-line {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: dt('oxwordbank.line.gap');
    min-height: calc(dt('oxwordbank.tile.height') * 2 + 1.5rem);
    padding: 0.25rem 0 0.5rem;
    /* Two ruled lines to write on. */
    background-image: linear-gradient(to bottom, transparent calc(dt('oxwordbank.tile.height') + 0.3rem), dt('oxwordbank.line.rule.color') calc(dt('oxwordbank.tile.height') + 0.3rem), dt('oxwordbank.line.rule.color') calc(dt('oxwordbank.tile.height') + 0.3rem + 1px), transparent calc(dt('oxwordbank.tile.height') + 0.3rem + 1px));
    background-size: 100% calc(dt('oxwordbank.tile.height') + 0.5rem);
    background-repeat: repeat-y;
    border-radius: dt('oxwordbank.line.border.radius');
    transition: box-shadow 0.15s;
  }
  .ox-word-bank-line-success { box-shadow: 0 0 0 2px color-mix(in srgb, dt('oxwordbank.line.success.color') 55%, transparent); }
  .ox-word-bank-line-danger { box-shadow: 0 0 0 2px color-mix(in srgb, dt('oxwordbank.line.danger.color') 55%, transparent); }
  .ox-word-bank-empty {
    align-self: center;
    height: dt('oxwordbank.tile.height');
    line-height: dt('oxwordbank.tile.height');
    color: dt('oxwordbank.empty.color');
    font-size: dt('oxwordbank.empty.font.size');
  }
  .ox-word-bank-bank {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: dt('oxwordbank.bank.gap');
  }
  .ox-word-bank-slot { display: inline-flex; }
  .ox-word-bank-tile {
    box-sizing: border-box;
    height: dt('oxwordbank.tile.height');
    padding: dt('oxwordbank.tile.padding');
    border: 1px solid dt('oxwordbank.tile.border.color');
    border-bottom-width: 3px;
    border-radius: dt('oxwordbank.tile.border.radius');
    background: dt('oxwordbank.tile.background');
    color: dt('oxwordbank.tile.color');
    font: inherit;
    font-size: dt('oxwordbank.tile.font.size');
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
  }
  .ox-word-bank-tile:hover:not(:disabled) { background: dt('oxwordbank.tile.hover.background'); }
  .ox-word-bank-tile:active:not(:disabled) {
    border-bottom-width: 1px;
    transform: translateY(2px);
  }
  .ox-word-bank-tile:focus-visible {
    outline: dt('oxwordbank.tile.focus.ring.width') dt('oxwordbank.tile.focus.ring.style') dt('oxwordbank.tile.focus.ring.color');
    outline-offset: dt('oxwordbank.tile.focus.ring.offset');
  }
  .ox-word-bank-tile:disabled { cursor: default; }
  .ox-word-bank-tile-gone {
    display: inline-flex;
    align-items: center;
    border-color: transparent;
    background: dt('oxwordbank.tile.hover.background');
    color: transparent;
    cursor: default;
  }
  .cdk-drag-preview.ox-word-bank-slot .ox-word-bank-tile {
    box-shadow: 0 6px 16px color-mix(in srgb, dt('oxwordbank.tile.shadow.color') 18%, transparent);
  }
  .ox-word-bank-slot.cdk-drag-placeholder .ox-word-bank-tile {
    border-style: dashed;
    color: transparent;
  }
  .ox-word-bank-slot.cdk-drag-animating { transition: transform 0.2s cubic-bezier(0, 0, 0.2, 1); }
  @media (prefers-reduced-motion: reduce) {
    .ox-word-bank-slot.cdk-drag-animating,
    .ox-word-bank-line { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { $disabled(): boolean } }) => ['ox-word-bank p-component', { 'p-disabled': instance.$disabled() }],
  line: ({ status }: { status: 'success' | 'danger' | undefined }) => [
    'ox-word-bank-line',
    { 'ox-word-bank-line-success': status === 'success', 'ox-word-bank-line-danger': status === 'danger' },
  ],
  bank: 'ox-word-bank-bank',
  slot: 'ox-word-bank-slot',
  tile: 'ox-word-bank-tile',
  tileGone: 'ox-word-bank-tile ox-word-bank-tile-gone',
  empty: 'ox-word-bank-empty',
};

@Injectable()
export class WordBankStyle extends OxStyle {
  override name = 'oxwordbank';
  override tokens = wordBankTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum WordBankClasses {
  root = 'ox-word-bank',
  line = 'ox-word-bank-line',
  success = 'ox-word-bank-line-success',
  danger = 'ox-word-bank-line-danger',
  bank = 'ox-word-bank-bank',
  slot = 'ox-word-bank-slot',
  tile = 'ox-word-bank-tile',
  gone = 'ox-word-bank-tile-gone',
  empty = 'ox-word-bank-empty',
}
