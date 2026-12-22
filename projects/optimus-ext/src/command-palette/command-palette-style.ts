import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { commandPaletteTokens } from './command-palette-tokens';

/** The CSS of `ox-command-palette`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-command-palette { display: block; min-width: 0; }
  .ox-command-palette-dialog {
    position: fixed;
    inset: 0;
    z-index: dt('oxcommandpalette.root.zIndex');
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: dt('oxcommandpalette.root.paddingTop') 1rem 1rem;
  }
  .ox-command-palette-mask { position: absolute; inset: 0; background: color-mix(in srgb, dt('oxcommandpalette.mask.color') dt('oxcommandpalette.mask.tint'), transparent); }
  .ox-command-palette-panel {
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    max-height: dt('oxcommandpalette.panel.maxHeight');
    overflow: hidden;
    border: 1px solid dt('oxcommandpalette.panel.borderColor');
    border-radius: dt('oxcommandpalette.panel.borderRadius');
    background: dt('oxcommandpalette.panel.background');
    color: dt('oxcommandpalette.panel.color');
  }
  .ox-command-palette-dialog .ox-command-palette-panel {
    width: min(dt('oxcommandpalette.panel.width'), 100%);
    box-shadow: 0 1.5rem 3rem color-mix(in srgb, dt('oxcommandpalette.panel.shadowColor') dt('oxcommandpalette.panel.shadowTint'), transparent);
  }
  .ox-command-palette-search {
    display: flex;
    align-items: center;
    gap: dt('oxcommandpalette.search.gap');
    padding: dt('oxcommandpalette.search.padding');
    border-bottom: 1px solid dt('oxcommandpalette.panel.borderColor');
    color: dt('oxcommandpalette.search.color');
  }
  .ox-command-palette-input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: dt('oxcommandpalette.input.color');
    font: inherit;
    font-size: dt('oxcommandpalette.search.fontSize');
  }
  .ox-command-palette-esc { padding: 0 0.375rem; border: 1px solid dt('oxcommandpalette.kbd.borderColor'); border-radius: 0.25rem; color: dt('oxcommandpalette.kbd.color'); font-family: inherit; font-size: 0.75rem; }
  .ox-command-palette-summary { padding: 0.5rem 1rem; color: dt('oxcommandpalette.detail.color'); font-size: dt('oxcommandpalette.detail.fontSize'); }
  .ox-command-palette-list { flex: 1; min-height: 0; overflow-y: auto; padding: 0.375rem; }
  .ox-command-palette-heading { padding: dt('oxcommandpalette.heading.padding'); color: dt('oxcommandpalette.heading.color'); font-size: dt('oxcommandpalette.heading.fontSize'); font-weight: 600; }
  .ox-command-palette-option {
    display: flex;
    align-items: center;
    gap: dt('oxcommandpalette.option.gap');
    padding: dt('oxcommandpalette.option.paddingY') dt('oxcommandpalette.option.paddingX');
    border-radius: dt('oxcommandpalette.option.borderRadius');
    color: inherit;
    text-decoration: none;
    cursor: pointer;
  }
  .ox-command-palette-option-active { background: dt('oxcommandpalette.option.activeBackground'); color: dt('oxcommandpalette.option.activeColor'); }
  .ox-command-palette-icon { flex: none; width: 1rem; text-align: center; }
  .ox-command-palette-label { flex: 0 1 auto; min-width: 0; overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
  .ox-command-palette-match { background: transparent; color: dt('oxcommandpalette.match.color'); font-weight: dt('oxcommandpalette.match.fontWeight'); }
  .ox-command-palette-option-active .ox-command-palette-match { color: inherit; text-decoration: underline; }
  .ox-command-palette-detail { flex: 1 0 6rem; min-width: 0; overflow: hidden; color: dt('oxcommandpalette.detail.color'); font-size: dt('oxcommandpalette.detail.fontSize'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-command-palette-tag { flex: none; color: dt('oxcommandpalette.detail.color'); font-size: 0.75rem; }
  .ox-command-palette-shortcut { flex: none; margin-inline-start: auto; }
  .ox-command-palette-empty,
  .ox-command-palette-loading { margin: 0; padding: 1rem; color: dt('oxcommandpalette.detail.color'); }
  .ox-command-palette-more { display: flex; justify-content: center; padding: 0.25rem; }
  .ox-command-palette-footer { padding: 0.375rem 1rem; border-top: 1px solid dt('oxcommandpalette.panel.borderColor'); color: dt('oxcommandpalette.hint.color'); font-size: dt('oxcommandpalette.hint.fontSize'); }
`;

const classes = {
  root: ({ dialog }: { dialog: boolean }) => ['ox-command-palette p-component', { 'ox-command-palette-dialog': dialog }],
  mask: 'ox-command-palette-mask',
  panel: 'ox-command-palette-panel',
  search: 'ox-command-palette-search',
  searchIcon: 'ox-command-palette-search-icon',
  input: 'ox-command-palette-input',
  esc: 'ox-command-palette-esc',
  summary: 'ox-command-palette-summary',
  list: 'ox-command-palette-list',
  group: 'ox-command-palette-group',
  heading: 'ox-command-palette-heading',
  option: ({ active }: { active: boolean }) => ['ox-command-palette-option', { 'ox-command-palette-option-active': active }],
  icon: 'ox-command-palette-icon',
  label: 'ox-command-palette-label',
  match: 'ox-command-palette-match',
  detail: 'ox-command-palette-detail',
  tag: 'ox-command-palette-tag',
  shortcut: 'ox-command-palette-shortcut',
  empty: 'ox-command-palette-empty',
  loading: 'ox-command-palette-loading',
  more: 'ox-command-palette-more',
  footer: 'ox-command-palette-footer',
};

@Injectable()
export class CommandPaletteStyle extends OxStyle {
  override name = 'oxcommandpalette';
  override tokens = commandPaletteTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CommandPaletteClasses {
  root = 'ox-command-palette',
  mask = 'ox-command-palette-mask',
  panel = 'ox-command-palette-panel',
  search = 'ox-command-palette-search',
  input = 'ox-command-palette-input',
  esc = 'ox-command-palette-esc',
  summary = 'ox-command-palette-summary',
  list = 'ox-command-palette-list',
  heading = 'ox-command-palette-heading',
  option = 'ox-command-palette-option',
  icon = 'ox-command-palette-icon',
  label = 'ox-command-palette-label',
  match = 'ox-command-palette-match',
  detail = 'ox-command-palette-detail',
  tag = 'ox-command-palette-tag',
  shortcut = 'ox-command-palette-shortcut',
  empty = 'ox-command-palette-empty',
  loading = 'ox-command-palette-loading',
  more = 'ox-command-palette-more',
  footer = 'ox-command-palette-footer',
}
