import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapMarkersTokens } from './map-markers-tokens';

/** The CSS of `ox-map-markers` (the list of places beside the canvas) and `ox-map-marker`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* The canvas draws the places; this list is the same places for the keyboard and a screen reader. */
  .ox-map-markers {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .ox-map-markers-list { margin: 0; padding: 0; list-style: none; }
  .ox-map-markers-item {
    margin: 0;
    padding: dt('oxmapmarkers.item.padding');
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
  }

  .ox-map-marker { position: absolute; display: block; cursor: default; color: dt('oxmapmarkers.marker.color'); }
  .ox-map-marker-draggable { cursor: grab; touch-action: none; }
  .ox-map-marker-dragging { cursor: grabbing; }
  .ox-map-marker:focus-visible { outline: 2px solid dt('oxmapmarkers.marker.focusRingColor'); outline-offset: 2px; border-radius: 50%; }
  .ox-map-marker-dot {
    display: block;
    box-sizing: border-box;
    width: dt('oxmapmarkers.dot.size');
    height: dt('oxmapmarkers.dot.size');
    border: 2px solid dt('oxmapmarkers.dot.borderColor');
    border-radius: 50%;
    background: dt('oxmapmarkers.dot.background');
    box-shadow: dt('oxmapmarkers.dot.shadow');
  }
  .ox-map-marker-dragging .ox-map-marker-dot { transform: scale(1.15); }
  @media (prefers-reduced-motion: no-preference) {
    .ox-map-marker-dot { transition: transform 120ms ease; }
  }
`;

const classes = {
  root: 'ox-map-markers p-component',
  list: 'ox-map-markers-list',
  item: 'ox-map-markers-item',
  marker: ({ instance }: { instance: { draggable(): boolean; dragging(): boolean } }) => [
    'ox-map-marker p-component',
    { 'ox-map-marker-draggable': instance.draggable(), 'ox-map-marker-dragging': instance.dragging() },
  ],
  dot: 'ox-map-marker-dot',
};

@Injectable()
export class MapMarkersStyle extends OxStyle {
  override name = 'oxmapmarkers';
  override tokens = mapMarkersTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapMarkersClasses {
  root = 'ox-map-markers',
  list = 'ox-map-markers-list',
  item = 'ox-map-markers-item',
  marker = 'ox-map-marker',
  dot = 'ox-map-marker-dot',
}
