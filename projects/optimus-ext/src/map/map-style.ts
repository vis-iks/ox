import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapTokens } from './map-tokens';

/** The CSS of `ox-map`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map {
    position: relative;
    display: block;
    box-sizing: border-box;
    overflow: hidden;
    min-width: 0;
    height: dt('oxmap.root.height');
    border: 1px solid dt('oxmap.root.borderColor');
    border-radius: dt('oxmap.root.borderRadius');
    background: dt('oxmap.root.background');
    color: dt('oxmap.root.color');
    isolation: isolate;
  }
  .ox-map-flush { height: 100%; border: 0; border-radius: 0; }
  .ox-map-canvas .maplibregl-canvas:focus-visible { outline: 2px solid dt('oxmap.root.focusRingColor'); outline-offset: -2px; }
  .ox-map-overlay { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
  /* :where weighs nothing, so what a part says about itself wins, whichever style loads first. */
  :where(.ox-map-overlay > *) { pointer-events: auto; }
  .ox-map-corners {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    grid-template: 'tl t tr' minmax(0, auto) 'l . r' minmax(0, 1fr) 'bl b br' minmax(0, auto) / minmax(0, 1fr) minmax(0, auto) minmax(0, 1fr);
    gap: dt('oxmap.corner.gap');
    padding: dt('oxmap.corner.inset');
    pointer-events: none;
  }
  .ox-map-corner { display: flex; flex-direction: column; gap: dt('oxmap.corner.gap'); min-width: 0; min-height: 0; }
  :where(.ox-map-corner > *) { pointer-events: auto; max-width: 100%; }
  .ox-map-corner-top-left { grid-area: tl; align-items: flex-start; }
  .ox-map-corner-top { grid-area: t; align-items: center; }
  .ox-map-corner-top-right { grid-area: tr; align-items: flex-end; }
  .ox-map-corner-bottom-left { grid-area: bl; align-items: flex-start; justify-content: flex-end; }
  .ox-map-corner-bottom { grid-area: b; align-items: center; justify-content: flex-end; }
  /* A corner takes the whole width while the others of its row are empty: half of a phone is too little for a panel. */
  .ox-map-corners:has(> .ox-map-corner-top:empty):has(> .ox-map-corner-top-right:empty) > .ox-map-corner-top-left,
  .ox-map-corners:has(> .ox-map-corner-top-left:empty):has(> .ox-map-corner-top-right:empty) > .ox-map-corner-top,
  .ox-map-corners:has(> .ox-map-corner-top-left:empty):has(> .ox-map-corner-top:empty) > .ox-map-corner-top-right,
  .ox-map-corners:has(> .ox-map-corner-bottom:empty):has(> .ox-map-corner-bottom-right:empty) > .ox-map-corner-bottom-left,
  .ox-map-corners:has(> .ox-map-corner-bottom-left:empty):has(> .ox-map-corner-bottom-right:empty) > .ox-map-corner-bottom,
  .ox-map-corners:has(> .ox-map-corner-bottom-left:empty):has(> .ox-map-corner-bottom:empty) > .ox-map-corner-bottom-right { grid-column: 1 / -1; }
  /* Room for MapLibre's credit under the last corner. */
  .ox-map-corner-bottom-right { grid-area: br; align-items: flex-end; justify-content: flex-end; padding-bottom: dt('oxmap.credit.space'); }
  .ox-map-notice {
    padding: dt('oxmap.notice.padding');
    border: 1px solid dt('oxmap.root.borderColor');
    border-radius: dt('oxmap.notice.borderRadius');
    background: dt('oxmap.notice.background');
    color: dt('oxmap.notice.color');
    font-size: dt('oxmap.notice.fontSize');
  }
`;

const classes = {
  root: ({ instance }: { instance: { flush(): boolean } }) => ['ox-map p-component', { 'ox-map-flush': instance.flush() }],
  canvas: 'ox-map-canvas',
  overlay: 'ox-map-overlay',
  corners: 'ox-map-corners',
  corner: ({ at }: { at?: string }) => ['ox-map-corner', `ox-map-corner-${at}`],
  notice: 'ox-map-notice',
};

@Injectable()
export class MapStyle extends OxStyle {
  override name = 'oxmap';
  override tokens = mapTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapClasses {
  root = 'ox-map',
  canvas = 'ox-map-canvas',
  overlay = 'ox-map-overlay',
  corners = 'ox-map-corners',
  corner = 'ox-map-corner',
  notice = 'ox-map-notice',
}
