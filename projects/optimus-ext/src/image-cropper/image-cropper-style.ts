import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { imageCropperTokens } from './image-cropper-tokens';

/** The CSS of `ox-image-cropper`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-image-cropper {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: dt('oximagecropper.root.gap');
  }
  .ox-image-cropper-view {
    position: relative;
    width: var(--ox-image-cropper-width);
    height: var(--ox-image-cropper-height);
    overflow: hidden;
    border-radius: dt('oximagecropper.view.borderRadius');
    background: dt('oximagecropper.view.background');
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  .ox-image-cropper-view:active { cursor: grabbing; }
  .ox-image-cropper-view:focus-visible {
    outline: 2px solid dt('oximagecropper.view.focusRing.color');
    outline-offset: 2px;
  }
  .ox-image-cropper-image {
    position: absolute;
    max-width: none;
    pointer-events: none;
  }
  .ox-image-cropper-mask {
    position: absolute;
    inset: 0;
    pointer-events: none;
    box-shadow: inset 0 0 0 1px dt('oximagecropper.mask.borderColor');
  }
  .ox-image-cropper-circle .ox-image-cropper-mask {
    background: radial-gradient(
      circle closest-side at center,
      transparent calc(100% - 1px),
      color-mix(in srgb, dt('oximagecropper.mask.background') dt('oximagecropper.mask.opacity'), transparent) 100%
    );
  }
  .ox-image-cropper-zoom {
    display: flex;
    align-items: center;
    gap: dt('oximagecropper.zoom.gap');
    width: var(--ox-image-cropper-width);
    color: dt('oximagecropper.zoom.color');
    font-size: dt('oximagecropper.zoom.fontSize');
  }
  .ox-image-cropper-slider {
    flex: 1 1 auto;
    min-width: 0;
    /* Half the handle hangs over each end of the track: a margin keeps it off the icons. */
    margin-inline: calc(var(--p-slider-handle-width, 1.125rem) / 2 + 2px);
  }
`;

interface Params {
  circle?: boolean;
}

const classes = {
  root: ({ circle }: Params) => ['ox-image-cropper p-component', { 'ox-image-cropper-circle': circle }],
  view: 'ox-image-cropper-view',
  image: 'ox-image-cropper-image',
  mask: 'ox-image-cropper-mask',
  zoom: 'ox-image-cropper-zoom',
  slider: 'ox-image-cropper-slider',
};

@Injectable()
export class ImageCropperStyle extends OxStyle {
  override name = 'oximagecropper';
  override tokens = imageCropperTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ImageCropperClasses {
  root = 'ox-image-cropper',
  view = 'ox-image-cropper-view',
  image = 'ox-image-cropper-image',
  mask = 'ox-image-cropper-mask',
  zoom = 'ox-image-cropper-zoom',
  slider = 'ox-image-cropper-slider',
}
