import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapVehiclesTokens } from './map-vehicles-tokens';

/** The CSS of `ox-map-vehicles` (the list of vehicles beside the canvas), in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* The canvas draws the vehicles; this list is the same vehicles for the keyboard and a screen reader. */
  .ox-mapvehicles {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .ox-mapvehicles-list { margin: 0; padding: 0; list-style: none; }
  .ox-mapvehicles-item { margin: 0; padding: dt('oxmapvehicles.item.padding'); border: 0 none; background: none; color: inherit; font: inherit; }
`;

const classes = { root: 'ox-mapvehicles p-component', list: 'ox-mapvehicles-list', item: 'ox-mapvehicles-item' };

@Injectable()
export class MapVehiclesStyle extends OxStyle {
  override name = 'oxmapvehicles';
  override tokens = mapVehiclesTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapVehiclesClasses {
  root = 'ox-mapvehicles',
  list = 'ox-mapvehicles-list',
  item = 'ox-mapvehicles-item',
}
