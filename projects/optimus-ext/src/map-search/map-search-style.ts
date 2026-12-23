import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapSearchTokens } from './map-search-tokens';

/** The CSS of `ox-map-search`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-search { position: relative; display: block; box-sizing: border-box; min-width: 0; width: 100%; max-width: dt('oxmapsearch.root.maxWidth'); }
  .ox-map-search-field {
    position: relative;
    display: flex;
    align-items: center;
    border: 1px solid dt('oxmapsearch.field.borderColor');
    border-radius: dt('oxmapsearch.field.borderRadius');
    background: dt('oxmapsearch.field.background');
    box-shadow: dt('oxmapsearch.field.shadow');
  }
  .ox-map-search-field:focus-within { border-color: dt('oxmapsearch.field.focusBorderColor'); }
  .ox-map-search-glyph { flex: none; padding-inline-start: 0.75rem; color: dt('oxmapsearch.meta.color'); }
  .ox-map-search-input.p-inputtext { flex: 1 1 auto; min-width: 0; border: 0; background: transparent; box-shadow: none; }
  /* The browser's own cross would stand beside the clear button. */
  .ox-map-search-input::-webkit-search-cancel-button { display: none; }
  .ox-map-search-spinner { flex: none; color: dt('oxmapsearch.meta.color'); }
  .ox-map-search-clear { flex: none; margin-inline-end: 0.125rem; }
  .ox-map-search-panel {
    position: absolute;
    inset-inline: 0;
    top: calc(100% + 0.25rem);
    z-index: 5;
    box-sizing: border-box;
    max-height: dt('oxmapsearch.panel.maxHeight');
    overflow-y: auto;
    padding: dt('oxmapsearch.panel.padding');
    border: 1px solid dt('oxmapsearch.panel.borderColor');
    border-radius: dt('oxmapsearch.panel.borderRadius');
    background: dt('oxmapsearch.panel.background');
    color: dt('oxmapsearch.option.color');
    box-shadow: dt('oxmapsearch.panel.shadow');
  }
  .ox-map-search-list { margin: 0; padding: 0; list-style: none; }
  .ox-map-search-group {
    padding: 0.5rem 0.5rem 0.25rem;
    color: dt('oxmapsearch.group.color');
    font-size: dt('oxmapsearch.group.fontSize');
    font-weight: 600;
  }
  .ox-map-search-option {
    display: flex;
    align-items: center;
    gap: dt('oxmapsearch.option.gap');
    padding: dt('oxmapsearch.option.padding');
    border-radius: dt('oxmapsearch.option.borderRadius');
    cursor: pointer;
  }
  .ox-map-search-option-active { background: dt('oxmapsearch.option.activeBackground'); color: dt('oxmapsearch.option.activeColor'); }
  .ox-map-search-link { display: contents; color: inherit; text-decoration: none; }
  .ox-map-search-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxmapsearch.icon.size');
    height: dt('oxmapsearch.icon.size');
    border-radius: 50%;
    background: var(--ox-place-color, dt('oxmapsearch.icon.background'));
    color: dt('oxmapsearch.icon.color');
  }
  .ox-map-search-text { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; line-height: 1.3; }
  .ox-map-search-title,
  .ox-map-search-subtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-search-title { font-size: dt('oxmapsearch.title.fontSize'); font-weight: 500; }
  .ox-map-search-match { background: none; color: inherit; font-weight: 700; }
  .ox-map-search-subtitle,
  .ox-map-search-distance { color: dt('oxmapsearch.meta.color'); font-size: dt('oxmapsearch.meta.fontSize'); }
  .ox-map-search-option-active .ox-map-search-subtitle,
  .ox-map-search-option-active .ox-map-search-distance { color: inherit; }
  .ox-map-search-distance { flex: none; font-variant-numeric: tabular-nums; }
  .ox-map-search-status { padding: 0.75rem 0.5rem; color: dt('oxmapsearch.meta.color'); font-size: dt('oxmapsearch.meta.fontSize'); }
  .ox-map-search-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) {
    .ox-map-search .pi-spin { animation: none; }
  }
`;

const classes = {
  root: 'ox-map-search p-component',
  field: 'ox-map-search-field',
  glyph: 'ox-map-search-glyph',
  input: 'ox-map-search-input',
  spinner: 'ox-map-search-spinner',
  clear: 'ox-map-search-clear',
  panel: 'ox-map-search-panel',
  list: 'ox-map-search-list',
  group: 'ox-map-search-group',
  option: ({ active }: { active?: boolean }) => ['ox-map-search-option', { 'ox-map-search-option-active': active }],
  link: 'ox-map-search-link',
  icon: 'ox-map-search-icon',
  text: 'ox-map-search-text',
  title: 'ox-map-search-title',
  match: 'ox-map-search-match',
  subtitle: 'ox-map-search-subtitle',
  distance: 'ox-map-search-distance',
  status: 'ox-map-search-status',
  hidden: 'ox-map-search-hidden',
};

@Injectable()
export class MapSearchStyle extends OxStyle {
  override name = 'oxmapsearch';
  override tokens = mapSearchTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapSearchClasses {
  root = 'ox-map-search',
  field = 'ox-map-search-field',
  glyph = 'ox-map-search-glyph',
  input = 'ox-map-search-input',
  spinner = 'ox-map-search-spinner',
  clear = 'ox-map-search-clear',
  panel = 'ox-map-search-panel',
  list = 'ox-map-search-list',
  group = 'ox-map-search-group',
  option = 'ox-map-search-option',
  link = 'ox-map-search-link',
  icon = 'ox-map-search-icon',
  text = 'ox-map-search-text',
  title = 'ox-map-search-title',
  match = 'ox-map-search-match',
  subtitle = 'ox-map-search-subtitle',
  distance = 'ox-map-search-distance',
  status = 'ox-map-search-status',
  hidden = 'ox-map-search-hidden',
}
