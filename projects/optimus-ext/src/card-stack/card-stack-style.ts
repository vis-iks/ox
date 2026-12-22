import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { cardStackTokens } from './card-stack-tokens';

/** The CSS of `ox-card-stack`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-card-stack {
    display: block;
  }
  .ox-card-stack-stack {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: dt('oxcardstack.root.min.height');
    border-radius: dt('oxcardstack.root.border.radius');
    outline: none;
  }
  .ox-card-stack-stack:focus-visible {
    outline: dt('focus.ring.width') dt('focus.ring.style') dt('focus.ring.color');
    outline-offset: 4px;
  }
  .ox-card-stack-card {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border: 1px solid dt('oxcardstack.card.border.color');
    border-radius: dt('oxcardstack.card.border.radius');
    background: dt('oxcardstack.card.background');
    box-shadow: dt('oxcardstack.card.shadow');
    transition: transform 0.2s ease;
    touch-action: none;
    user-select: none;
  }
  .ox-card-stack-card-top {
    cursor: grab;
    transition: none;
  }
  .ox-card-stack-card-top:active { cursor: grabbing; }
  .ox-card-stack-card-flying {
    transition: transform dt('oxcardstack.card.transition.duration') ease-in;
  }
  .ox-card-stack-card-fading {
    opacity: 0;
    transition: opacity 0.13s linear;
  }
  .ox-card-stack-stamp {
    position: absolute;
    top: 1.75rem;
    padding: dt('oxcardstack.stamp.padding');
    border: dt('oxcardstack.stamp.border.width') solid currentColor;
    border-radius: dt('oxcardstack.stamp.border.radius');
    background: color-mix(in srgb, dt('oxcardstack.card.background') 70%, transparent);
    font-size: dt('oxcardstack.stamp.font.size');
    font-weight: dt('oxcardstack.stamp.font.weight');
    letter-spacing: dt('oxcardstack.stamp.letter.spacing');
    pointer-events: none;
    opacity: 0;
  }
  .ox-card-stack-stamp-like {
    left: 1.25rem;
    color: dt('oxcardstack.like.color');
    transform: rotate(-14deg);
  }
  .ox-card-stack-stamp-nope {
    right: 1.25rem;
    color: dt('oxcardstack.nope.color');
    transform: rotate(14deg);
  }
  .ox-card-stack-stamp-super {
    bottom: 5rem;
    top: auto;
    left: 50%;
    color: dt('oxcardstack.super.color');
    transform: translateX(-50%) rotate(-6deg);
  }
  .ox-card-stack-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    border: 1px dashed dt('oxcardstack.empty.border.color');
    border-radius: dt('oxcardstack.root.border.radius');
    color: dt('oxcardstack.empty.color');
    text-align: center;
  }
  .ox-card-stack-hint {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-card-stack-card,
    .ox-card-stack-card-flying { transition: none; }
    .ox-card-stack-card-fading { transition: opacity 0.13s linear; }
  }
`;

const classes = {
  root: 'ox-card-stack p-component',
  stack: 'ox-card-stack-stack',
  card: 'ox-card-stack-card',
  stampLike: 'ox-card-stack-stamp ox-card-stack-stamp-like',
  stampNope: 'ox-card-stack-stamp ox-card-stack-stamp-nope',
  stampSuper: 'ox-card-stack-stamp ox-card-stack-stamp-super',
  empty: 'ox-card-stack-empty',
  hint: 'ox-card-stack-hint',
};

@Injectable()
export class CardStackStyle extends OxStyle {
  override name = 'oxcardstack';
  override tokens = cardStackTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CardStackClasses {
  root = 'ox-card-stack',
  stack = 'ox-card-stack-stack',
  card = 'ox-card-stack-card',
  cardTop = 'ox-card-stack-card-top',
  cardFlying = 'ox-card-stack-card-flying',
  cardFading = 'ox-card-stack-card-fading',
  stamp = 'ox-card-stack-stamp',
  empty = 'ox-card-stack-empty',
  hint = 'ox-card-stack-hint',
}
