import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { panoramaViewerTokens } from './panorama-viewer-tokens';

/** The CSS of `ox-panorama-viewer`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-panorama-viewer {
    display: block;
    position: relative;
    min-height: dt('oxpanoramaviewer.root.min.height');
    overflow: hidden;
    border-radius: dt('oxpanoramaviewer.root.border.radius');
    background: dt('oxpanoramaviewer.root.background');
  }
  .ox-panorama-viewer-canvas {
    display: block;
    width: 100%;
    height: 100%;
    min-height: inherit;
    cursor: grab;
    touch-action: none;
  }
  .ox-panorama-viewer-canvas:active { cursor: grabbing; }
  .ox-panorama-viewer-canvas:focus-visible {
    outline: dt('focus.ring.width') dt('focus.ring.style') dt('focus.ring.color');
    outline-offset: -2px;
  }
  .ox-panorama-viewer-image {
    display: block;
    width: 100%;
    height: 100%;
    min-height: inherit;
    object-fit: contain;
  }
  .ox-panorama-viewer-compass {
    position: absolute;
    top: dt('oxpanoramaviewer.compass.offset');
    right: dt('oxpanoramaviewer.compass.offset');
    padding: dt('oxpanoramaviewer.compass.padding');
    border-radius: dt('oxpanoramaviewer.compass.border.radius');
    background: dt('oxpanoramaviewer.compass.background');
    color: dt('oxpanoramaviewer.compass.color');
    font-size: dt('oxpanoramaviewer.compass.font.size');
    font-variant-numeric: tabular-nums;
  }
`;

const classes = {
  root: ({ instance }: { instance: { sphere(): boolean } }) => ['ox-panorama-viewer p-component', { 'ox-panorama-viewer-flat': !instance.sphere() }],
  canvas: 'ox-panorama-viewer-canvas',
  image: 'ox-panorama-viewer-image',
  compass: 'ox-panorama-viewer-compass',
};

@Injectable()
export class PanoramaViewerStyle extends OxStyle {
  override name = 'oxpanoramaviewer';
  override tokens = panoramaViewerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PanoramaViewerClasses {
  root = 'ox-panorama-viewer',
  canvas = 'ox-panorama-viewer-canvas',
  image = 'ox-panorama-viewer-image',
  compass = 'ox-panorama-viewer-compass',
}
