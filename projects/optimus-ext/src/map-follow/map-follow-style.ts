import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapFollowTokens } from './map-follow-tokens';

/** The CSS of `ox-map-follow`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-follow { display: flex; flex-direction: column; align-items: flex-end; gap: dt('oxmapfollow.root.gap'); pointer-events: none; }
  .ox-map-follow-card {
    display: inline-flex;
    box-sizing: border-box;
    align-items: center;
    gap: dt('oxmapfollow.card.gap');
    padding: dt('oxmapfollow.card.padding');
    border: 1px solid dt('oxmapfollow.card.borderColor');
    border-radius: dt('oxmapfollow.card.borderRadius');
    background: dt('oxmapfollow.card.background');
    color: dt('oxmapfollow.card.color');
    box-shadow: dt('oxmapfollow.card.shadow');
    pointer-events: auto;
  }
  .ox-map-follow-button.p-button { min-width: dt('oxmapfollow.button.size'); height: dt('oxmapfollow.button.size'); border-radius: dt('oxmapfollow.button.borderRadius'); }
  .ox-map-follow-button.p-button { gap: 0.375rem; padding: 0 0.5rem; }
  .ox-map-follow-button.p-button:focus-visible { outline: 2px solid dt('oxmapfollow.button.focusRingColor'); outline-offset: 1px; }
  .ox-map-follow-following.p-button { background: dt('oxmapfollow.active.background'); color: dt('oxmapfollow.active.color'); border-color: transparent; }
  .ox-map-follow-following.p-button:not(:disabled):hover { background: dt('oxmapfollow.active.hoverBackground'); color: dt('oxmapfollow.active.color'); }
  .ox-map-follow-problem {
    display: flex;
    box-sizing: border-box;
    align-items: flex-start;
    gap: 0.375rem;
    max-width: 16rem;
    margin: 0;
    padding: dt('oxmapfollow.problem.padding');
    border: 1px solid dt('oxmapfollow.problem.borderColor');
    border-radius: dt('oxmapfollow.problem.borderRadius');
    background: dt('oxmapfollow.card.background');
    color: dt('oxmapfollow.card.color');
    box-shadow: dt('oxmapfollow.card.shadow');
    font-size: dt('oxmapfollow.problem.fontSize');
    pointer-events: auto;
  }
`;

const classes = {
  root: 'ox-map-follow',
  card: 'ox-map-follow-card',
  button: ({ state }: { state?: string }) => ['ox-map-follow-button', `ox-map-follow-${state}`],
  stop: 'ox-map-follow-button',
  problem: 'ox-map-follow-problem',
};

@Injectable()
export class MapFollowStyle extends OxStyle {
  override name = 'oxmapfollow';
  override tokens = mapFollowTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapFollowClasses {
  root = 'ox-map-follow',
  card = 'ox-map-follow-card',
  button = 'ox-map-follow-button',
  problem = 'ox-map-follow-problem',
}
