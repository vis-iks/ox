import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { collapsibleSelectButtonTokens } from './collapsible-selectbutton-tokens';

/** The CSS of `p-selectbutton[oxCollapsible]`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* Keeps its natural width, so that width can be measured and compared with the room there is. */
  .p-selectbutton.ox-collapsible-selectbutton {
    flex: none;
  }
  .p-selectbutton.ox-collapsible-selectbutton-collapsed {
    display: none;
  }
  /* The select that stands in: as wide as the longest choice (no jump between choices), with tight insets. */
  .p-select.ox-collapsible-selectbutton-select {
    flex: none;
    max-width: 100%;
    width: calc(var(--ox-collapsible-chars, 1) * 1ch + dt('oxcollapsibleselectbutton.select.extra.width'));
  }
  .p-select.ox-collapsible-selectbutton-select .p-select-label {
    padding-inline: dt('oxcollapsibleselectbutton.select.label.padding');
    text-overflow: clip;
  }
  .p-select.ox-collapsible-selectbutton-select .p-select-dropdown {
    width: dt('oxcollapsibleselectbutton.select.dropdown.width');
  }
`;

const classes = {
  root: ({ instance }: { instance: { collapsed(): boolean } }) => ['ox-collapsible-selectbutton', { 'ox-collapsible-selectbutton-collapsed': instance.collapsed() }],
  select: 'ox-collapsible-selectbutton-select',
};

@Injectable()
export class CollapsibleSelectButtonStyle extends OxStyle {
  override name = 'oxcollapsibleselectbutton';
  override tokens = collapsibleSelectButtonTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CollapsibleSelectButtonClasses {
  root = 'ox-collapsible-selectbutton',
  collapsed = 'ox-collapsible-selectbutton-collapsed',
  select = 'ox-collapsible-selectbutton-select',
}
