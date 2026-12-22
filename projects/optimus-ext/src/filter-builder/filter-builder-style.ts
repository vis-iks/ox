import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { filterBuilderTokens } from './filter-builder-tokens';

/** The CSS of `ox-filter-builder`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-filter-builder {
    display: flex;
    flex-direction: column;
    gap: dt('oxfilterbuilder.root.gap');
    min-width: 0;
  }
  .ox-filter-builder-group {
    display: flex;
    flex-direction: column;
    gap: dt('oxfilterbuilder.group.gap');
  }
  .ox-filter-builder-nested {
    padding: dt('oxfilterbuilder.nested.padding');
    border: 1px solid dt('oxfilterbuilder.nested.borderColor');
    border-left: 3px solid color-mix(in srgb, dt('oxfilterbuilder.nested.accent.color') dt('oxfilterbuilder.nested.accent.mix'), transparent);
    border-radius: dt('oxfilterbuilder.nested.borderRadius');
  }
  .ox-filter-builder-join {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .ox-filter-builder-join-label {
    color: dt('oxfilterbuilder.label.color');
    font-size: dt('oxfilterbuilder.label.fontSize');
  }
  .ox-filter-builder-row {
    display: grid;
    grid-template-columns: minmax(7rem, 1fr) minmax(7rem, 0.8fr) minmax(8rem, 1.2fr) auto;
    gap: dt('oxfilterbuilder.row.gap');
    align-items: center;
  }
  .ox-filter-builder-value { min-width: 0; display: block; }
  .ox-filter-builder-value-two {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: dt('oxfilterbuilder.row.gap');
  }
  .ox-filter-builder-field,
  .ox-filter-builder-operator,
  .ox-filter-builder-input,
  .ox-filter-builder-value .p-select,
  .ox-filter-builder-value .p-datepicker,
  .ox-filter-builder-value .p-inputnumber {
    display: flex;
    width: 100%;
    min-width: 0;
  }
  .ox-filter-builder-value input.p-inputtext { width: 100%; }
  /* Narrow: field and operator on the first line with the remove button, the value under them. */
  @media (max-width: 40rem) {
    .ox-filter-builder-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; }
    .ox-filter-builder-value { grid-column: 1 / 3; grid-row: 2; }
  }
  .ox-filter-builder-empty {
    margin: 0;
    color: dt('oxfilterbuilder.label.color');
    font-size: dt('oxfilterbuilder.label.fontSize');
  }
  .ox-filter-builder-add { display: flex; gap: 0.25rem; }
  .ox-filter-builder-footer {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px solid dt('oxfilterbuilder.footer.borderColor');
  }
  .ox-filter-builder-dirty {
    color: dt('oxfilterbuilder.label.color');
    font-size: dt('oxfilterbuilder.label.fontSize');
  }
  .ox-filter-builder-dirty .pi {
    color: dt('oxfilterbuilder.dirty.color');
    font-size: 0.5rem;
    vertical-align: middle;
  }
  .ox-filter-builder-spacer { flex: 1; }
`;

const classes = {
  root: 'ox-filter-builder p-component',
  group: ({ nested }: { nested: boolean }) => ['ox-filter-builder-group', { 'ox-filter-builder-nested': nested }],
  join: 'ox-filter-builder-join',
  joinLabel: 'ox-filter-builder-join-label',
  joinButtons: 'ox-filter-builder-join-buttons',
  row: 'ox-filter-builder-row',
  field: 'ox-filter-builder-field',
  operator: 'ox-filter-builder-operator',
  value: ({ two }: { two: boolean }) => ['ox-filter-builder-value', { 'ox-filter-builder-value-two': two }],
  input: 'ox-filter-builder-input',
  remove: 'ox-filter-builder-remove',
  empty: 'ox-filter-builder-empty',
  add: 'ox-filter-builder-add',
  addButton: 'ox-filter-builder-add-button',
  footer: 'ox-filter-builder-footer',
  dirty: 'ox-filter-builder-dirty',
  spacer: 'ox-filter-builder-spacer',
  clear: 'ox-filter-builder-clear',
  apply: 'ox-filter-builder-apply',
};

@Injectable()
export class FilterBuilderStyle extends OxStyle {
  override name = 'oxfilterbuilder';
  override tokens = filterBuilderTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FilterBuilderClasses {
  root = 'ox-filter-builder',
  group = 'ox-filter-builder-group',
  nested = 'ox-filter-builder-nested',
  join = 'ox-filter-builder-join',
  joinLabel = 'ox-filter-builder-join-label',
  row = 'ox-filter-builder-row',
  field = 'ox-filter-builder-field',
  operator = 'ox-filter-builder-operator',
  value = 'ox-filter-builder-value',
  input = 'ox-filter-builder-input',
  remove = 'ox-filter-builder-remove',
  empty = 'ox-filter-builder-empty',
  add = 'ox-filter-builder-add',
  footer = 'ox-filter-builder-footer',
  dirty = 'ox-filter-builder-dirty',
  clear = 'ox-filter-builder-clear',
  apply = 'ox-filter-builder-apply',
}
