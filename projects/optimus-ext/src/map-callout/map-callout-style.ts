import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapCalloutTokens } from './map-callout-tokens';

/** The CSS of `ox-map-callout`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-callout {
    --ox-map-callout-accent: dt('oxmapcallout.accent.color');
    --ox-map-callout-border: dt('oxmapcallout.border.color');
    --ox-map-callout-border-width: 1px;
    --ox-map-callout-tail: 18px;
    /* Half the tail's diagonal is how far it sticks out: 10px, the popover's gutter. */
    --ox-map-callout-tail-size: 14px;
    --ox-map-callout-tail-offset: calc(var(--ox-map-callout-tail-size) / -2 - var(--ox-map-callout-border-width));
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: flex-start;
    box-sizing: border-box;
    width: var(--ox-map-callout-width, max-content);
    max-width: min(var(--ox-map-callout-width, dt('oxmapcallout.max.width')), 100% - 16px);
    /* Never taller than the map: a long card scrolls in its body. The host itself never clips (its
       tail sits outside it, and a scroller moved by a transform leaves a stale layer behind in Chrome). */
    max-height: calc(100% - 16px);
    border: var(--ox-map-callout-border-width) solid var(--ox-map-callout-border);
    border-radius: dt('oxmapcallout.border.radius');
    background: dt('oxmapcallout.background');
    color: dt('oxmapcallout.color');
    box-shadow: dt('oxmapcallout.shadow');
    overflow-wrap: anywhere;
    pointer-events: none;
    will-change: transform;
  }
  /* Over the map's overlay, which gives its children the pointer. */
  .ox-map-callout.ox-map-callout-interactive,
  .ox-map-overlay > .ox-map-callout.ox-map-callout-interactive { pointer-events: auto; }
  .ox-map-overlay > .ox-map-callout:not(.ox-map-callout-interactive) { pointer-events: none; }
  .ox-map-callout-body {
    position: relative;
    z-index: 1;
    flex: 1 1 auto;
    box-sizing: border-box;
    min-width: 0;
    max-height: 100%;
    padding: dt('oxmapcallout.body.padding');
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: inherit;
  }
  .ox-map-callout-closable .ox-map-callout-body { padding-inline-end: 0.5rem; }
  /* As high as a line of text, with the button over it: their middles line up in every font. */
  .ox-map-callout-close { position: relative; z-index: 1; display: flex; flex: none; align-items: center; height: 1lh; margin-block-start: dt('oxmapcallout.body.padding'); margin-inline-end: calc(dt('oxmapcallout.body.padding') - 0.25rem); pointer-events: auto; }
  .ox-map-callout-close .p-button.p-button-icon-only { width: 2rem; height: 2rem; }
  .ox-map-callout-accent, .ox-map-callout-bubble {
    --ox-map-callout-border: var(--ox-map-callout-accent);
    --ox-map-callout-border-width: dt('oxmapcallout.accent.width');
  }
  .ox-map-callout-bubble { border-radius: dt('oxmapcallout.bubble.border.radius'); }

  /* The tail: a rotated square behind the content, on the edge facing the point, in the frame's border. */
  .ox-map-callout::after {
    content: '';
    position: absolute;
    box-sizing: border-box;
    width: var(--ox-map-callout-tail-size);
    height: var(--ox-map-callout-tail-size);
    border: 0 solid var(--ox-map-callout-border);
    background: dt('oxmapcallout.background');
    transform: rotate(45deg);
  }
  .ox-map-callout[data-side='above']::after, .ox-map-callout[data-side='below']::after { left: calc(var(--ox-map-callout-tail) - var(--ox-map-callout-tail-size) / 2 - var(--ox-map-callout-border-width)); }
  .ox-map-callout[data-side='left']::after, .ox-map-callout[data-side='right']::after { top: calc(var(--ox-map-callout-tail) - var(--ox-map-callout-tail-size) / 2 - var(--ox-map-callout-border-width)); }
  .ox-map-callout[data-side='above']::after { bottom: var(--ox-map-callout-tail-offset); border-right-width: var(--ox-map-callout-border-width); border-bottom-width: var(--ox-map-callout-border-width); }
  .ox-map-callout[data-side='below']::after { top: var(--ox-map-callout-tail-offset); border-left-width: var(--ox-map-callout-border-width); border-top-width: var(--ox-map-callout-border-width); }
  .ox-map-callout[data-side='left']::after { right: var(--ox-map-callout-tail-offset); border-top-width: var(--ox-map-callout-border-width); border-right-width: var(--ox-map-callout-border-width); }
  .ox-map-callout[data-side='right']::after { left: var(--ox-map-callout-tail-offset); border-bottom-width: var(--ox-map-callout-border-width); border-left-width: var(--ox-map-callout-border-width); }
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
