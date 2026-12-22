import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { durationInputTokens } from './duration-input-tokens';

/** The CSS of `ox-duration-input`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-duration-input {
    display: block;
  }
  .ox-duration-input-input { width: 100%; }
  .ox-duration-input-error {
    margin: dt('oxdurationinput.root.gap') 0 0;
    color: dt('oxdurationinput.error.color');
    font-size: dt('oxdurationinput.error.fontSize');
  }
`;

const classes = {
  root: 'ox-duration-input p-component',
  input: 'ox-duration-input-input',
  error: 'ox-duration-input-error',
};

@Injectable()
export class DurationInputStyle extends OxStyle {
  override name = 'oxdurationinput';
  override tokens = durationInputTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DurationInputClasses {
  root = 'ox-duration-input',
  input = 'ox-duration-input-input',
  error = 'ox-duration-input-error',
}
