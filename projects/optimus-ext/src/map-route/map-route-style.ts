import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapRouteTokens } from './map-route-tokens';

/** The CSS of `ox-map-route` (the lists of routes and stops beside the canvas), in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* The canvas draws the route; these lists are the same routes and stops for the keyboard and a screen reader. */
  .ox-map-route {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .ox-map-route-routes,
  .ox-map-route-stops { margin: 0; padding: 0; list-style: none; }
  .ox-map-route-route,
  .ox-map-route-stop {
    margin: 0;
    padding: dt('oxmaproute.item.padding');
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
  }
`;

const classes = {
  root: 'ox-map-route p-component',
  routes: 'ox-map-route-routes',
  route: 'ox-map-route-route',
  stops: 'ox-map-route-stops',
  stop: 'ox-map-route-stop',
};

@Injectable()
export class MapRouteStyle extends OxStyle {
  override name = 'oxmaproute';
  override tokens = mapRouteTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapRouteClasses {
  root = 'ox-map-route',
  routes = 'ox-map-route-routes',
  route = 'ox-map-route-route',
  stops = 'ox-map-route-stops',
  stop = 'ox-map-route-stop',
}
