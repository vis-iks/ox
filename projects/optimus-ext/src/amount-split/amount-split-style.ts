import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { amountSplitTokens } from './amount-split-tokens';

/** The CSS of `ox-amount-split`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-amount-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: dt('oxamountsplit.gap'); min-width: 0; container-type: inline-size; }
  .ox-amount-split-list { margin: 0; padding: 0; border: 1px solid dt('oxamountsplit.list.border.color'); border-radius: dt('oxamountsplit.list.border.radius'); list-style: none; }
  .ox-amount-split-row { display: flex; align-items: center; gap: dt('oxamountsplit.row.gap'); box-sizing: border-box; min-height: dt('oxamountsplit.row.min.height'); padding: dt('oxamountsplit.row.padding'); }
  .ox-amount-split-row + .ox-amount-split-row { border-top: 1px solid dt('oxamountsplit.list.border.color'); }
  .ox-amount-split-name { display: flex; flex: 1; align-items: center; gap: 0.5rem; min-width: 0; overflow-wrap: anywhere; cursor: pointer; }
  .ox-amount-split-out .ox-amount-split-name { color: dt('oxamountsplit.name.out.color'); }
  .ox-amount-split-field { flex: none; width: dt('oxamountsplit.field.width'); }
  .ox-amount-split-field-shares { width: dt('oxamountsplit.field.shares.width'); }
  .ox-amount-split-field input { width: 100%; min-width: 0; text-align: end; }
  .ox-amount-split-field-shares input { text-align: center; }
  .ox-amount-split-field-shares .p-inputnumber-button { width: 2.25rem; padding: 0; }
  .ox-amount-split-part { flex: none; min-width: dt('oxamountsplit.part.width'); color: dt('oxamountsplit.part.color'); text-align: end; font-variant-numeric: tabular-nums; }
  .ox-amount-split-out .ox-amount-split-part { color: dt('oxamountsplit.part.out.color'); }
  .ox-amount-split-foot { margin: 0; color: dt('oxamountsplit.foot.color'); font-size: dt('oxamountsplit.foot.font.size'); font-variant-numeric: tabular-nums; }
  .ox-amount-split-foot-problem { color: dt('oxamountsplit.foot.problem.color'); }
  @container (max-width: 22rem) {
    .ox-amount-split-part { min-width: 0; }
    /* The number and the amount go under the name. */
    .ox-amount-split-shares .ox-amount-split-row { flex-wrap: wrap; row-gap: 0.25rem; }
    .ox-amount-split-shares .ox-amount-split-name { flex-basis: calc(100% - 3rem); }
    .ox-amount-split-shares .ox-amount-split-field { margin-inline-start: 2rem; }
    .ox-amount-split-shares .ox-amount-split-part { margin-inline-start: auto; }
  }
`;

interface Params {
  way?: string;
  out?: boolean;
  problem?: boolean;
}

const classes = {
  root: ({ instance }: { instance: { way(): string; $disabled(): boolean } }) => ['ox-amount-split p-component', `ox-amount-split-${instance.way()}`, { 'p-disabled': instance.$disabled() }],
  ways: 'ox-amount-split-ways',
  list: 'ox-amount-split-list',
  row: ({ out }: Params) => ['ox-amount-split-row', { 'ox-amount-split-out': out }],
  name: 'ox-amount-split-name',
  field: ({ way }: Params) => ['ox-amount-split-field', { 'ox-amount-split-field-shares': way === 'shares' }],
  part: 'ox-amount-split-part',
  foot: ({ problem }: Params) => ['ox-amount-split-foot', { 'ox-amount-split-foot-problem': problem }],
};

@Injectable()
export class AmountSplitStyle extends OxStyle {
  override name = 'oxamountsplit';
  override tokens = amountSplitTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AmountSplitClasses {
  root = 'ox-amount-split',
  ways = 'ox-amount-split-ways',
  list = 'ox-amount-split-list',
  row = 'ox-amount-split-row',
  name = 'ox-amount-split-name',
  field = 'ox-amount-split-field',
  part = 'ox-amount-split-part',
  foot = 'ox-amount-split-foot',
}
