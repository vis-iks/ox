import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { qrCodeTokens } from './qr-code-tokens';

/** The CSS of `ox-qr-code`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-qr-code {
    display: inline-flex;
    width: dt('oxqrcode.root.width');
    max-width: 100%;
  }
  .ox-qr-code-svg {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    border: dt('oxqrcode.border.width') solid dt('oxqrcode.border.color');
    border-radius: dt('oxqrcode.border.radius');
  }
  .ox-qr-code-light { fill: dt('oxqrcode.background.color'); }
  .ox-qr-code-dark { fill: dt('oxqrcode.modules.color'); }
`;

const classes = {
  root: 'ox-qr-code p-component',
  svg: 'ox-qr-code-svg',
  light: 'ox-qr-code-light',
  dark: 'ox-qr-code-dark',
};

@Injectable()
export class QrCodeStyle extends OxStyle {
  override name = 'oxqrcode';
  override tokens = qrCodeTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum QrCodeClasses {
  root = 'ox-qr-code',
  svg = 'ox-qr-code-svg',
  light = 'ox-qr-code-light',
  dark = 'ox-qr-code-dark',
}
