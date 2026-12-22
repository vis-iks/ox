import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapCalloutTokens } from './map-callout-tokens';

/** The CSS of `ox-map-callout`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-callout {
    --ox-map-callout-accent: dt('oxmapcallout.root.accentColor');
    --ox-map-callout-border: dt('oxmapcallout.root.borderColor');
    --ox-map-callout-tail: 18px;
    --ox-map-callout-tail-size: 10px;
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: var(--ox-map-callout-width, 15rem);
    max-width: calc(100% - 16px);
    /* Never taller than the map: a long card scrolls in its body. The host itself never clips (its
       tail sits outside it, and a scroller moved by a transform leaves a stale layer behind in Chrome). */
    max-height: calc(100% - 16px);
    border: 1px solid var(--ox-map-callout-border);
    border-radius: dt('oxmapcallout.root.borderRadius');
    background: dt('oxmapcallout.root.background');
    color: dt('oxmapcallout.root.color');
    box-shadow: dt('oxmapcallout.root.shadow');
    font-size: dt('oxmapcallout.root.fontSize');
    line-height: 1.4;
    overflow-wrap: anywhere;
    pointer-events: none;
    will-change: transform;
  }
  /* Over the map's overlay, which gives its children the pointer. */
  .ox-map-callout.ox-map-callout-interactive,
  .ox-map-overlay > .ox-map-callout.ox-map-callout-interactive { pointer-events: auto; }
  .ox-map-overlay > .ox-map-callout:not(.ox-map-callout-interactive) { pointer-events: none; }
  .ox-map-callout-body {
    min-height: 0;
    padding: dt('oxmapcallout.body.padding');
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: inherit;
  }
  .ox-map-callout-closable .ox-map-callout-body { padding-inline-end: 2.25rem; }
  .ox-map-callout-close { position: absolute; top: 0.125rem; inset-inline-end: 0.125rem; z-index: 1; }
  .ox-map-callout-accent { border-top: dt('oxmapcallout.root.accentWidth') solid var(--ox-map-callout-accent); }
  .ox-map-callout-bubble {
    --ox-map-callout-border: var(--ox-map-callout-accent);
    border: 2px solid var(--ox-map-callout-accent);
    border-radius: calc(dt('oxmapcallout.root.borderRadius') * 2);
  }

  /* The tail: a rotated square on the edge facing the point, in the frame's border. */
  .ox-map-callout::after {
    content: '';
    position: absolute;
    width: var(--ox-map-callout-tail-size);
    height: var(--ox-map-callout-tail-size);
    border: 0 solid var(--ox-map-callout-border);
    background: dt('oxmapcallout.root.background');
    transform: rotate(45deg);
  }
  .ox-map-callout-bubble::after { --ox-map-callout-tail-width: 2px; }
  .ox-map-callout[data-side='above']::after {
    bottom: -6px;
    left: calc(var(--ox-map-callout-tail) - 5px);
    border-width: 0 var(--ox-map-callout-tail-width, 1px) var(--ox-map-callout-tail-width, 1px) 0;
  }
  .ox-map-callout[data-side='below']::after {
    top: -6px;
    left: calc(var(--ox-map-callout-tail) - 5px);
    border-width: var(--ox-map-callout-tail-width, 1px) 0 0 var(--ox-map-callout-tail-width, 1px);
  }
  /* Below a card with an accent bar, the tail joins the bar. */
  .ox-map-callout-accent:not(.ox-map-callout-bubble)[data-side='below']::after {
    top: -8px;
    border-color: var(--ox-map-callout-accent);
    background: var(--ox-map-callout-accent);
  }
  .ox-map-callout[data-side='left']::after {
    top: calc(var(--ox-map-callout-tail) - 5px);
    right: -6px;
    border-width: var(--ox-map-callout-tail-width, 1px) var(--ox-map-callout-tail-width, 1px) 0 0;
  }
  .ox-map-callout[data-side='right']::after {
    top: calc(var(--ox-map-callout-tail) - 5px);
    left: -6px;
    border-width: 0 0 var(--ox-map-callout-tail-width, 1px) var(--ox-map-callout-tail-width, 1px);
  }
`;

const classes = {
  root: ({ instance }: { instance: { variant(): string; accent(): string | null; interactive(): boolean; closable(): boolean } }) => [
    'ox-map-callout p-component',
    {
      'ox-map-callout-bubble': instance.variant() === 'bubble',
      'ox-map-callout-accent': !!instance.accent(),
      'ox-map-callout-interactive': instance.interactive(),
      'ox-map-callout-closable': instance.closable(),
    },
  ],
  body: 'ox-map-callout-body',
  close: 'ox-map-callout-close',
};

@Injectable()
export class MapCalloutStyle extends OxStyle {
  override name = 'oxmapcallout';
  override tokens = mapCalloutTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapCalloutClasses {
  root = 'ox-map-callout',
  body = 'ox-map-callout-body',
  close = 'ox-map-callout-close',
}
