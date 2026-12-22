import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { panZoomTokens } from './pan-zoom-tokens';

/** The CSS of `ox-pan-zoom`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-pan-zoom {
    position: relative;
    display: block;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    container-type: inline-size;
    background: dt('oxpanzoom.root.background');
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  .ox-pan-zoom-panning { cursor: grabbing; }
  .ox-pan-zoom:focus-visible { outline: 2px solid dt('oxpanzoom.focusRing.color'); outline-offset: -2px; }
  .ox-pan-zoom-world { position: absolute; top: 0; left: 0; transform-origin: 0 0; }
  .ox-pan-zoom-dock {
    position: absolute;
    right: dt('oxpanzoom.dock.offset');
    bottom: dt('oxpanzoom.dock.offset');
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: dt('oxpanzoom.dock.gap');
    cursor: default;
    pointer-events: none;
  }
  .ox-pan-zoom-toolbar {
    display: flex;
    align-items: center;
    gap: dt('oxpanzoom.card.gap');
    padding: dt('oxpanzoom.card.padding');
    border: 1px solid dt('oxpanzoom.card.borderColor');
    border-radius: dt('oxpanzoom.card.borderRadius');
    background: dt('oxpanzoom.card.background');
    box-shadow: dt('oxpanzoom.card.shadow');
    pointer-events: auto;
  }
  .ox-pan-zoom-dock > * { pointer-events: auto; }
  .ox-pan-zoom-zoom {
    min-width: dt('oxpanzoom.zoom.minWidth');
    color: dt('oxpanzoom.zoom.color');
    font-size: dt('oxpanzoom.zoom.fontSize');
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .ox-pan-zoom-toolbar .ox-pan-zoom-button.p-button {
    width: dt('oxpanzoom.button.size');
    height: dt('oxpanzoom.button.size');
    min-height: dt('oxpanzoom.button.size');
    padding: 0;
    border-radius: dt('oxpanzoom.button.borderRadius');
    color: dt('oxpanzoom.button.color');
  }
  .ox-pan-zoom-toolbar .ox-pan-zoom-button.p-button:not(:disabled):hover { background: dt('oxpanzoom.button.hoverBackground'); color: dt('oxpanzoom.button.hoverColor'); }
  .ox-pan-zoom-toolbar .ox-pan-zoom-button .p-button-icon { font-size: dt('oxpanzoom.button.iconSize'); }
  .ox-pan-zoom-toolbar .ox-pan-zoom-button.p-button:focus-visible { outline: 2px solid dt('oxpanzoom.button.focusRingColor'); outline-offset: 1px; }
`;

const classes = {
  root: ({ instance }: { instance: { controller(): { panning(): boolean } } }) => ['ox-pan-zoom p-component', { 'ox-pan-zoom-panning': instance.controller().panning() }],
  world: 'ox-pan-zoom-world',
  dock: 'ox-pan-zoom-dock',
  toolbar: 'ox-pan-zoom-toolbar',
  button: 'ox-pan-zoom-button',
  zoom: 'ox-pan-zoom-zoom',
};

@Injectable()
export class PanZoomStyle extends OxStyle {
  override name = 'oxpanzoom';
  override tokens = panZoomTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PanZoomClasses {
  root = 'ox-pan-zoom',
  world = 'ox-pan-zoom-world',
  dock = 'ox-pan-zoom-dock',
  toolbar = 'ox-pan-zoom-toolbar',
  button = 'ox-pan-zoom-button',
  zoom = 'ox-pan-zoom-zoom',
}
