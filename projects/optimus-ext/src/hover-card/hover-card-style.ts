import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { hoverCardTokens } from './hover-card-tokens';

/** The CSS of `oxHoverCard`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* Twice the class: the CDK gives its pane a max-width of its own. */
  .ox-hover-card.ox-hover-card { max-width: min(dt('oxhovercard.max.width'), calc(100vw - 1rem)); }
  .ox-hover-card {
    box-sizing: border-box;
    padding: dt('oxhovercard.padding');
    border: 1px solid dt('oxhovercard.border.color');
    border-radius: dt('oxhovercard.border.radius');
    background: dt('oxhovercard.background');
    color: dt('oxhovercard.color');
    box-shadow: dt('oxhovercard.shadow');
    animation: ox-hover-card-in dt('oxhovercard.transition.duration') ease-out;
  }
  @keyframes ox-hover-card-in { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .ox-hover-card { animation: none; } }
`;

const classes = {
  root: 'ox-hover-card-target',
  card: 'ox-hover-card p-component',
};

@Injectable()
export class HoverCardStyle extends OxStyle {
  override name = 'oxhovercard';
  override tokens = hoverCardTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum HoverCardClasses {
  root = 'ox-hover-card-target',
  card = 'ox-hover-card',
}
