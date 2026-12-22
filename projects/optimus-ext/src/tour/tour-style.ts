import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { tourTokens } from './tour-tokens';

/** The CSS of `ox-tour`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-tour { display: contents; }
  .ox-tour-layer { position: fixed; inset: 0; }
  .ox-tour-catch, .ox-tour-mask { position: absolute; inset: 0; }
  .ox-tour-mask { background: dt('oxtour.mask.background'); }
  .ox-tour-spot {
    position: absolute;
    border-radius: dt('oxtour.spot.border.radius');
    outline: dt('oxtour.spot.border.width') solid dt('oxtour.spot.border.color');
    box-shadow: 0 0 0 100vmax dt('oxtour.mask.background');
    pointer-events: none;
    transition: top 0.2s ease, left 0.2s ease, width 0.2s ease, height 0.2s ease;
  }
  .ox-tour-card {
    position: absolute;
    display: flex;
    flex-direction: column;
    gap: dt('oxtour.card.gap');
    width: dt('oxtour.card.width');
    max-width: calc(100vw - 2rem);
    padding: dt('oxtour.card.padding');
    border: 1px solid dt('oxtour.card.border.color');
    border-radius: dt('oxtour.card.border.radius');
    background: dt('oxtour.card.background');
    color: dt('oxtour.card.color');
    box-shadow: dt('oxtour.card.shadow');
    box-sizing: border-box;
    outline: none;
  }
  .ox-tour-count { color: dt('oxtour.count.color'); font-size: dt('oxtour.count.font.size'); }
  .ox-tour-title { margin: 0; font-size: dt('oxtour.title.font.size'); font-weight: dt('oxtour.title.font.weight'); }
  .ox-tour-text {
    margin: 0;
    color: dt('oxtour.text.color');
    font-size: dt('oxtour.text.font.size');
    line-height: dt('oxtour.text.line.height');
  }
  .ox-tour-hints {
    display: flex;
    flex-wrap: wrap;
    gap: dt('oxtour.hints.gap');
    color: dt('oxtour.hints.color');
    font-size: dt('oxtour.hints.font.size');
  }
  .ox-tour-hint { display: inline-flex; align-items: center; gap: 0.375rem; }
  .ox-tour-actions { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; }
  .ox-tour-fill { flex: 1 1 auto; }
  .ox-tour-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-tour-spot { transition: none; }
  }
`;

const classes = {
  root: 'ox-tour',
  layer: 'ox-tour-layer p-component',
  catch: 'ox-tour-catch',
  mask: 'ox-tour-mask',
  spot: 'ox-tour-spot',
  card: 'ox-tour-card',
  count: 'ox-tour-count',
  title: 'ox-tour-title',
  text: 'ox-tour-text',
  hints: 'ox-tour-hints',
  hint: 'ox-tour-hint',
  actions: 'ox-tour-actions',
  fill: 'ox-tour-fill',
  live: 'ox-tour-live',
};

@Injectable()
export class TourStyle extends OxStyle {
  override name = 'oxtour';
  override tokens = tourTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum TourClasses {
  root = 'ox-tour',
  layer = 'ox-tour-layer',
  catch = 'ox-tour-catch',
  mask = 'ox-tour-mask',
  spot = 'ox-tour-spot',
  card = 'ox-tour-card',
  count = 'ox-tour-count',
  title = 'ox-tour-title',
  text = 'ox-tour-text',
  hints = 'ox-tour-hints',
  hint = 'ox-tour-hint',
  actions = 'ox-tour-actions',
  fill = 'ox-tour-fill',
  live = 'ox-tour-live',
}
