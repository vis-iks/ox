import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { denseTogglebuttonTokens } from './dense-togglebutton-tokens';

/**
 * The CSS of `p-togglebutton[oxDense]`, in Optimus's form: classes named per element, values as
 * `dt()` tokens. Written over `.p-togglebutton`, whose own style is always loaded; the colours are
 * the toggle button's, so only the size changes.
 */
const style = `
  .p-togglebutton.ox-dense-togglebutton {
    min-height: dt('oxdensetogglebutton.root.min.height');
    padding: dt('oxdensetogglebutton.root.padding');
    border-radius: dt('oxdensetogglebutton.root.border.radius');
    font-size: dt('oxdensetogglebutton.root.font.size');
  }
  .p-togglebutton.ox-dense-togglebutton .p-togglebutton-content {
    gap: dt('oxdensetogglebutton.content.gap');
    padding: dt('oxdensetogglebutton.content.padding');
  }
  .p-togglebutton.ox-dense-togglebutton .p-togglebutton-icon {
    font-size: dt('oxdensetogglebutton.icon.size');
  }
  .p-togglebutton.ox-dense-togglebutton:not(.p-togglebutton-fluid) {
    flex: none;
    white-space: nowrap;
  }
`;

const classes = {
  root: 'ox-dense-togglebutton',
};

@Injectable()
export class DenseTogglebuttonStyle extends OxStyle {
  override name = 'oxdensetogglebutton';
  override tokens = denseTogglebuttonTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DenseTogglebuttonClasses {
  root = 'ox-dense-togglebutton',
}
