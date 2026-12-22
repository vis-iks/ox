import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { counterPopoverTokens } from './counter-popover-tokens';

/** The CSS of `ox-counter-popover`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-counter-popover { display: inline-block; }
  .ox-counter-popover-panel {
    display: flex;
    flex-direction: column;
    gap: dt('oxcounterpopover.panel.gap');
    min-width: dt('oxcounterpopover.panel.min.width');
  }
  .ox-counter-popover-row {
    display: flex;
    align-items: center;
    gap: dt('oxcounterpopover.row.gap');
  }
  .ox-counter-popover-label { flex: 1; }
  .ox-counter-popover-value {
    min-width: dt('oxcounterpopover.value.min.width');
    text-align: center;
    font-weight: dt('oxcounterpopover.value.font.weight');
    font-variant-numeric: tabular-nums;
  }
  .ox-counter-popover-done { align-self: flex-end; }
`;

const classes = {
  root: 'ox-counter-popover p-component',
  trigger: 'ox-counter-popover-trigger',
  panel: 'ox-counter-popover-panel',
  row: 'ox-counter-popover-row',
  label: 'ox-counter-popover-label',
  step: 'ox-counter-popover-step',
  value: 'ox-counter-popover-value',
  done: 'ox-counter-popover-done',
};

@Injectable()
export class CounterPopoverStyle extends OxStyle {
  override name = 'oxcounterpopover';
  override tokens = counterPopoverTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CounterPopoverClasses {
  root = 'ox-counter-popover',
  trigger = 'ox-counter-popover-trigger',
  panel = 'ox-counter-popover-panel',
  row = 'ox-counter-popover-row',
  label = 'ox-counter-popover-label',
  step = 'ox-counter-popover-step',
  value = 'ox-counter-popover-value',
  done = 'ox-counter-popover-done',
}
