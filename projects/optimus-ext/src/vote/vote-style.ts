import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { voteTokens } from './vote-tokens';

/** The CSS of `ox-vote`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-vote {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: dt('oxvote.root.gap');
    min-width: dt('oxvote.root.min.width');
  }
  .ox-vote-horizontal {
    flex-direction: row;
    min-width: 0;
    padding: dt('oxvote.horizontal.padding');
    border-radius: dt('oxvote.horizontal.border.radius');
    background: dt('oxvote.horizontal.background');
  }
  .ox-vote .ox-vote-button.p-button {
    width: dt('oxvote.button.size');
    height: dt('oxvote.button.size');
    padding: 0;
    border: 0;
    border-radius: dt('oxvote.button.border.radius');
    background: none;
    color: dt('oxvote.button.color');
    box-shadow: none;
  }
  .ox-vote-horizontal .ox-vote-button.p-button { border-radius: 999px; }
  .ox-vote .ox-vote-button.p-button:not(:disabled):hover {
    background: dt('oxvote.button.hover.background');
    color: dt('oxvote.button.hover.color');
  }
  .ox-vote .ox-vote-button.p-button:disabled { opacity: dt('oxvote.button.disabled.opacity'); }
  .ox-vote-button svg { width: dt('oxvote.button.icon.size'); height: dt('oxvote.button.icon.size'); }
  /* The same arrow either way; a vote shows as colour on a soft tint of it. */
  .ox-vote .ox-vote-button-up.ox-vote-button-active.p-button {
    color: dt('oxvote.button.up.active.color');
    background: color-mix(in srgb, dt('oxvote.button.up.active.color') dt('oxvote.button.active.background.mix'), transparent);
  }
  .ox-vote .ox-vote-button-down.ox-vote-button-active.p-button {
    color: dt('oxvote.button.down.active.color');
    background: color-mix(in srgb, dt('oxvote.button.down.active.color') dt('oxvote.button.active.background.mix'), transparent);
  }
  .ox-vote-score {
    min-width: dt('oxvote.score.min.width');
    font-size: dt('oxvote.score.font.size');
    font-weight: dt('oxvote.score.font.weight');
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .ox-vote-score-up { color: dt('oxvote.button.up.active.color'); }
  .ox-vote-score-down { color: dt('oxvote.button.down.active.color'); }
`;

const classes = {
  root: ({ instance }: { instance: { orientation(): string } }) => ['ox-vote p-component', { 'ox-vote-horizontal': instance.orientation() === 'horizontal' }],
  button: ({ direction, active }: { direction: 'up' | 'down'; active: boolean }) => [
    'ox-vote-button',
    `ox-vote-button-${direction}`,
    { 'ox-vote-button-active': active },
  ],
  score: ({ vote }: { vote: number }) => ['ox-vote-score', { 'ox-vote-score-up': vote === 1, 'ox-vote-score-down': vote === -1 }],
};

@Injectable()
export class VoteStyle extends OxStyle {
  override name = 'oxvote';
  override tokens = voteTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum VoteClasses {
  root = 'ox-vote',
  button = 'ox-vote-button',
  score = 'ox-vote-score',
}
