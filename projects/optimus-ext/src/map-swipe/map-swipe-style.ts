import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapSwipeTokens } from './map-swipe-tokens';

/** The CSS of `ox-map-swipe`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-swipe { position: relative; display: block; width: 100%; height: 100%; min-height: 16rem; overflow: hidden; }
  /* Over a page's map: the gestures go through to it; only the divider and the credits take the pointer. */
  .ox-map-swipe-follow { position: absolute; inset: 0; min-height: 0; pointer-events: none; }
  .ox-map-swipe-follow .maplibregl-ctrl, .ox-map-swipe-follow .ox-map-swipe-divider { pointer-events: auto; }
  .ox-map-swipe-map { position: absolute; inset: 0; }
  .ox-map-swipe-clear { visibility: hidden; }
  .ox-map-swipe .maplibregl-ctrl-attrib.maplibregl-compact:not(:hover):not(:focus-within) .maplibregl-ctrl-attrib-inner { display: none; }
  .ox-map-swipe-label {
    position: absolute;
    top: dt('oxmapswipe.label.top');
    z-index: 2;
    padding: dt('oxmapswipe.label.padding');
    border-radius: dt('oxmapswipe.label.borderRadius');
    background: dt('oxmapswipe.label.background');
    color: dt('oxmapswipe.label.color');
    font-size: dt('oxmapswipe.label.fontSize');
    font-weight: 600;
  }
  .ox-map-swipe-label-left { left: dt('oxmapswipe.label.inset'); }
  .ox-map-swipe-label-right { right: dt('oxmapswipe.label.rightInset'); }
  .ox-map-swipe-divider {
    position: absolute;
    top: 0;
    bottom: 0;
    z-index: 3;
    width: dt('oxmapswipe.divider.width');
    margin-left: calc(dt('oxmapswipe.divider.width') / -2);
    background: dt('oxmapswipe.divider.background');
    cursor: ew-resize;
    touch-action: none;
  }
  .ox-map-swipe-divider:focus-visible { outline: dt('focus.ring.width') dt('focus.ring.style') dt('focus.ring.color'); outline-offset: dt('focus.ring.offset'); }
  .ox-map-swipe-handle {
    position: absolute;
    top: 50%;
    left: 50%;
    display: grid;
    place-items: center;
    width: dt('oxmapswipe.handle.size');
    height: dt('oxmapswipe.handle.size');
    border: 1px solid dt('oxmapswipe.handle.borderColor');
    border-radius: 50%;
    background: dt('oxmapswipe.handle.background');
    color: dt('oxmapswipe.handle.color');
    transform: translate(-50%, -50%);
    box-shadow: dt('oxmapswipe.handle.shadow');
  }
`;

const classes = {
  root: ({ instance }: { instance: { following(): boolean } }) => ['ox-map-swipe p-component', { 'ox-map-swipe-follow': instance.following() }],
  map: ({ clear }: { clear?: boolean }) => ['ox-map-swipe-map', { 'ox-map-swipe-clear': clear }],
  label: ({ side }: { side: 'left' | 'right' }) => ['ox-map-swipe-label', `ox-map-swipe-label-${side}`],
  divider: 'ox-map-swipe-divider',
  handle: 'ox-map-swipe-handle',
};

@Injectable()
export class MapSwipeStyle extends OxStyle {
  override name = 'oxmapswipe';
  override tokens = mapSwipeTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapSwipeClasses {
  root = 'ox-map-swipe',
  map = 'ox-map-swipe-map',
  label = 'ox-map-swipe-label',
  divider = 'ox-map-swipe-divider',
  handle = 'ox-map-swipe-handle',
}
