import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { newItemsPillTokens } from './new-items-pill-tokens';

/** The CSS of `ox-new-items-pill`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-new-items-pill {
    position: sticky;
    top: dt('oxnewitemspill.root.top');
    z-index: dt('oxnewitemspill.root.z.index');
    display: block;
    height: 0;
  }
  .ox-new-items-pill-wrap {
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .ox-new-items-pill-float {
    display: inline-flex;
    border-radius: dt('oxnewitemspill.float.border.radius');
    box-shadow: dt('oxnewitemspill.float.shadow');
    pointer-events: auto;
  }
`;

const classes = {
  root: 'ox-new-items-pill p-component',
  wrap: 'ox-new-items-pill-wrap',
  float: 'ox-new-items-pill-float',
};

@Injectable()
export class NewItemsPillStyle extends OxStyle {
  override name = 'oxnewitemspill';
  override tokens = newItemsPillTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum NewItemsPillClasses {
  root = 'ox-new-items-pill',
  wrap = 'ox-new-items-pill-wrap',
  float = 'ox-new-items-pill-float',
}
