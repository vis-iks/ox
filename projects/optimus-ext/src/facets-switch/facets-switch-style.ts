import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { facetsSwitchTokens } from './facets-switch-tokens';

/** The CSS of `ox-facets-switch`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-facets-switch {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: dt('oxfacetsswitch.root.padding');
  }
  .ox-facets-switch-label { flex: 1; min-width: 0; cursor: pointer; }
  .ox-facets-switch-count {
    color: dt('oxfacetsswitch.count.color');
    font-size: dt('oxfacetsswitch.count.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-facets-switch-empty .ox-facets-switch-label,
  .ox-facets-switch-empty .ox-facets-switch-count { color: dt('oxfacetsswitch.count.color'); opacity: dt('oxfacetsswitch.emptyOpacity'); }
`;

const classes = {
  root: ({ instance }: { instance: { count(): number | null; checked(): boolean } }) => [
    'ox-facets-switch p-component',
    { 'ox-facets-switch-empty': instance.count() === 0 && !instance.checked() },
  ],
  label: 'ox-facets-switch-label',
  count: 'ox-facets-switch-count',
};

@Injectable()
export class FacetsSwitchStyle extends OxStyle {
  override name = 'oxfacetsswitch';
  override tokens = facetsSwitchTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FacetsSwitchClasses {
  root = 'ox-facets-switch',
  label = 'ox-facets-switch-label',
  count = 'ox-facets-switch-count',
}
