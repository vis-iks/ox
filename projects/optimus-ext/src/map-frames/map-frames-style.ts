import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapFramesTokens } from './map-frames-tokens';

/** The CSS of `ox-map-frames`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-frames {
    display: flex;
    flex-direction: column;
    gap: dt('oxmapframes.root.gap');
    box-sizing: border-box;
    width: dt('oxmapframes.root.width');
    min-width: 0;
    max-width: 100%;
    padding: dt('oxmapframes.root.padding');
    border: 1px solid dt('oxmapframes.root.borderColor');
    border-radius: dt('oxmapframes.root.borderRadius');
    background: dt('oxmapframes.root.background');
    color: dt('oxmapframes.root.color');
    box-shadow: dt('oxmapframes.root.shadow');
  }
  .ox-map-frames-hidden { display: none; }
  .ox-map-frames-empty { margin: 0; color: dt('oxmapframes.empty.color'); font-size: dt('oxmapframes.empty.fontSize'); }
`;

const classes = {
  root: ({ instance }: { instance: { controls(): boolean } }) => ['ox-map-frames p-component', { 'ox-map-frames-hidden': !instance.controls() }],
  player: 'ox-map-frames-player',
  empty: 'ox-map-frames-empty',
};

@Injectable()
export class MapFramesStyle extends OxStyle {
  override name = 'oxmapframes';
  override tokens = mapFramesTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapFramesClasses {
  root = 'ox-map-frames',
  player = 'ox-map-frames-player',
  empty = 'ox-map-frames-empty',
}
