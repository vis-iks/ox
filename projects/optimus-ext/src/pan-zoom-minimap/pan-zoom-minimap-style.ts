import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { panZoomMinimapTokens } from './pan-zoom-minimap-tokens';

/** The CSS of `ox-pan-zoom-minimap`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-pan-zoom-minimap {
    display: block;
    box-sizing: border-box;
    width: dt('oxpanzoomminimap.root.width');
    height: dt('oxpanzoomminimap.root.height');
    border: 1px solid dt('oxpanzoomminimap.root.borderColor');
    border-radius: dt('oxpanzoomminimap.root.borderRadius');
    background: dt('oxpanzoomminimap.root.background');
    box-shadow: dt('oxpanzoomminimap.root.shadow');
    cursor: crosshair;
    touch-action: none;
  }
  .ox-pan-zoom-minimap[hidden] { display: none; }
  .ox-pan-zoom-minimap-item { fill: dt('oxpanzoomminimap.item.color'); opacity: dt('oxpanzoomminimap.item.opacity'); }
  .ox-pan-zoom-minimap-frame { fill: dt('oxpanzoomminimap.frame.background'); stroke: dt('oxpanzoomminimap.frame.borderColor'); }
  /* The surface is the size container: a narrow one gets a smaller overview, a very narrow one none (the buttons still work). */
  @container (max-width: 30rem) {
    .ox-pan-zoom-minimap { width: dt('oxpanzoomminimap.root.narrowWidth'); height: dt('oxpanzoomminimap.root.narrowHeight'); }
  }
  @container (max-width: 15rem) {
    .ox-pan-zoom-minimap { display: none; }
  }
`;

const classes = {
  root: 'ox-pan-zoom-minimap p-component',
  item: 'ox-pan-zoom-minimap-item',
  frame: 'ox-pan-zoom-minimap-frame',
};

@Injectable()
export class PanZoomMinimapStyle extends OxStyle {
  override name = 'oxpanzoomminimap';
  override tokens = panZoomMinimapTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PanZoomMinimapClasses {
  root = 'ox-pan-zoom-minimap',
  item = 'ox-pan-zoom-minimap-item',
  frame = 'ox-pan-zoom-minimap-frame',
}
