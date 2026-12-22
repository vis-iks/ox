import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { facetsTokens } from './facets-tokens';

/** The CSS of `ox-facets`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-facets {
    display: flex;
    flex-direction: column;
    gap: dt('oxfacets.root.gap');
    min-width: 0;
  }
  .ox-facets-group {
    border-top: dt('oxfacets.group.borderWidth') solid dt('oxfacets.group.borderColor');
    padding-top: dt('oxfacets.group.paddingTop');
    min-width: 0;
  }
  .ox-facets-body { min-width: 0; padding: dt('oxfacets.body.padding'); }
  .ox-facets-toggle-end .ox-facets-toggle { flex: 1; min-width: 0; text-align: start; }
  .ox-facets-toggle-end .ox-facets-chevron { order: 1; margin-inline-start: auto; }
  .ox-facets-item-empty { opacity: dt('oxfacets.item.emptyOpacity'); }
  .ox-facets-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 0 dt('oxfacets.head.gap');
    padding: dt('oxfacets.head.padding');
  }
  .ox-facets-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.125rem 0;
    border: 0;
    background: none;
    color: dt('oxfacets.toggle.color');
    font: inherit;
    font-size: dt('oxfacets.head.fontSize');
    font-weight: dt('oxfacets.toggle.fontWeight');
    cursor: pointer;
  }
  .ox-facets-toggle:focus-visible {
    outline: 2px solid dt('oxfacets.toggle.focusRing.color');
    outline-offset: 2px;
  }
  .ox-facets-chevron {
    font-size: 0.6875rem;
    color: dt('oxfacets.chevron.color');
  }
  .ox-facets-badge {
    padding: 0 0.375rem;
    border-radius: 1rem;
    background: dt('oxfacets.badge.background');
    color: dt('oxfacets.badge.color');
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
  }
  /* Taller than the head's text: the margins keep the head as high as it is without it. */
  .ox-facets-clear { display: inline-flex; }
  .ox-facets-clear .p-button { margin-block: -0.5rem; }
  .ox-facets-search { display: block; margin-bottom: 0.25rem; }
  .ox-facets-search .p-iconfield,
  .ox-facets-search input { width: 100%; }
  .ox-facets-list {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ox-facets-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: dt('oxfacets.item.paddingY') 0;
  }
  .ox-facets-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: dt('oxfacets.label.fontSize');
    cursor: pointer;
  }
  .ox-facets-count {
    color: dt('oxfacets.count.color');
    font-size: dt('oxfacets.count.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-facets-none {
    color: dt('oxfacets.count.color');
    font-size: dt('oxfacets.count.fontSize');
  }
`;

const classes = {
  root: ({ instance }: { instance: { togglePosition(): string } }) => ['ox-facets p-component', { 'ox-facets-toggle-end': instance.togglePosition() === 'end' }],
  group: 'ox-facets-group',
  head: 'ox-facets-head',
  toggle: 'ox-facets-toggle',
  chevron: 'ox-facets-chevron',
  badge: 'ox-facets-badge',
  clear: 'ox-facets-clear',
  search: 'ox-facets-search',
  list: 'ox-facets-list',
  body: 'ox-facets-body',
  item: ({ empty }: { empty?: boolean }) => ['ox-facets-item', { 'ox-facets-item-empty': empty }],
  checkbox: 'ox-facets-checkbox',
  label: 'ox-facets-label',
  count: 'ox-facets-count',
  none: 'ox-facets-none',
  more: 'ox-facets-more',
};

@Injectable()
export class FacetsStyle extends OxStyle {
  override name = 'oxfacets';
  override tokens = facetsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FacetsClasses {
  root = 'ox-facets',
  group = 'ox-facets-group',
  head = 'ox-facets-head',
  toggle = 'ox-facets-toggle',
  chevron = 'ox-facets-chevron',
  badge = 'ox-facets-badge',
  clear = 'ox-facets-clear',
  search = 'ox-facets-search',
  list = 'ox-facets-list',
  body = 'ox-facets-body',
  item = 'ox-facets-item',
  checkbox = 'ox-facets-checkbox',
  label = 'ox-facets-label',
  count = 'ox-facets-count',
  none = 'ox-facets-none',
  more = 'ox-facets-more',
}
