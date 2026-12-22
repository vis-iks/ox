import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { swatchesTokens } from './swatches-tokens';

/** The CSS of `ox-swatches`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-swatches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxswatches.root.gap');
  }
  .ox-swatches-swatch {
    flex: none;
    width: dt('oxswatches.swatch.size');
    height: dt('oxswatches.swatch.size');
    padding: 0;
    border: dt('oxswatches.swatch.gap.width') solid dt('oxswatches.swatch.gap.color');
    border-radius: 50%;
    box-shadow: 0 0 0 1px dt('oxswatches.swatch.border.color');
    cursor: pointer;
  }
  .ox-swatches-swatch-checked { box-shadow: 0 0 0 2px dt('oxswatches.swatch.checked.color'); }
  .ox-swatches-swatch:focus-visible {
    outline: dt('oxswatches.swatch.focus.ring.width') dt('oxswatches.swatch.focus.ring.style') dt('oxswatches.swatch.focus.ring.color');
    outline-offset: dt('oxswatches.swatch.focus.ring.offset');
  }
  .ox-swatches-sm { gap: dt('oxswatches.small.gap'); }
  .ox-swatches-sm .ox-swatches-swatch {
    width: dt('oxswatches.small.size');
    height: dt('oxswatches.small.size');
  }
  .ox-swatches.p-disabled .ox-swatches-swatch {
    cursor: default;
    opacity: 0.6;
  }
`;

const classes = {
  root: ({ instance }: { instance: { size(): string | undefined; $disabled(): boolean } }) => [
    'ox-swatches p-component',
    { 'ox-swatches-sm': instance.size() === 'small', 'p-disabled': instance.$disabled() },
  ],
  swatch: ({ checked }: { checked: boolean }) => ['ox-swatches-swatch', { 'ox-swatches-swatch-checked': checked }],
};

@Injectable()
export class SwatchesStyle extends OxStyle {
  override name = 'oxswatches';
  override tokens = swatchesTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SwatchesClasses {
  root = 'ox-swatches',
  swatch = 'ox-swatches-swatch',
  checked = 'ox-swatches-swatch-checked',
}
