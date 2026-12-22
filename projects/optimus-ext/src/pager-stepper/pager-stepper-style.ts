import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { pagerStepperTokens } from './pager-stepper-tokens';

/** The CSS of `ox-pager-stepper`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-pager-stepper {
    display: inline-flex;
    align-items: center;
    gap: dt('oxpagerstepper.root.gap');
    color: dt('oxpagerstepper.root.color');
    font-size: dt('oxpagerstepper.root.font.size');
    font-variant-numeric: tabular-nums;
  }
  .ox-pager-stepper[hidden] { display: none; }
  .ox-pager-stepper .ox-pager-stepper-button.p-button {
    width: dt('oxpagerstepper.button.size');
    height: dt('oxpagerstepper.button.size');
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: none;
    color: inherit;
    box-shadow: none;
  }
  .ox-pager-stepper .ox-pager-stepper-button.p-button:not(:disabled):hover {
    background: dt('oxpagerstepper.button.hover.background');
    color: dt('oxpagerstepper.button.hover.color');
  }
  .ox-pager-stepper .ox-pager-stepper-button.p-button:disabled { opacity: dt('oxpagerstepper.button.disabled.opacity'); }
  .ox-pager-stepper-button svg { width: dt('oxpagerstepper.button.icon.size'); height: dt('oxpagerstepper.button.icon.size'); }
  .ox-pager-stepper-position {
    min-width: dt('oxpagerstepper.position.min.width');
    text-align: center;
    white-space: nowrap;
  }
`;

const classes = {
  root: 'ox-pager-stepper p-component',
  button: 'ox-pager-stepper-button',
  position: 'ox-pager-stepper-position',
};

@Injectable()
export class PagerStepperStyle extends OxStyle {
  override name = 'oxpagerstepper';
  override tokens = pagerStepperTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PagerStepperClasses {
  root = 'ox-pager-stepper',
  button = 'ox-pager-stepper-button',
  position = 'ox-pager-stepper-position',
}
