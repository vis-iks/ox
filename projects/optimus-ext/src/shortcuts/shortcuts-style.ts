import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { shortcutsTokens } from './shortcuts-tokens';

/** The CSS of `ox-shortcuts` and `ox-shortcuts-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-shortcuts { display: inline-flex; }
  .ox-shortcuts-panel {
    display: flex;
    flex-direction: column;
    gap: dt('oxshortcuts.panel.gap');
    min-width: dt('oxshortcuts.panel.minWidth');
    max-width: calc(100vw - 2rem);
    /* The room beside the button, less the popover's padding and arrow, and never too little to read. */
    max-height: max(8rem, calc(var(--ox-shortcuts-room, 100vh) - 3rem));
    font-size: dt('oxshortcuts.panel.fontSize');
  }
  .ox-shortcuts-panel-long { width: min(dt('oxshortcuts.panel.longWidth'), calc(100vw - 2rem)); }
  .ox-shortcuts-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    margin: -0.25rem -0.5rem 0;
    padding-bottom: 0.25rem;
    border-bottom: 1px solid dt('oxshortcuts.actions.borderColor');
  }
  /* A phone has no keyboard: a help button shows its entries alone. */
  @media (max-width: 48rem) {
    .ox-shortcuts-panel-help > :not(.ox-shortcuts-actions) { display: none; }
    .ox-shortcuts-panel-help .ox-shortcuts-actions { min-width: 12rem; margin: -0.25rem -0.5rem; padding: 0; border: 0; }
  }
  .ox-shortcuts-list { display: flex; flex-direction: column; gap: dt('oxshortcuts.panel.gap'); min-height: 0; font-size: dt('oxshortcuts.panel.fontSize'); }
  .ox-shortcuts-head { display: flex; align-items: center; gap: 1rem; }
  .ox-shortcuts-title { flex: 1 1 auto; }
  .ox-shortcuts-search { position: relative; flex: 0 1 dt('oxshortcuts.search.width'); }
  .ox-shortcuts-search .p-inputtext { width: 100%; padding-inline-end: 2rem; }
  .ox-shortcuts-search input::-webkit-search-cancel-button { display: none; }
  .ox-shortcuts-clear {
    position: absolute;
    top: 50%;
    inset-inline-end: 0.375rem;
    transform: translateY(-50%);
    display: inline-flex;
    padding: 0.25rem;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: dt('oxshortcuts.label.color');
    cursor: pointer;
  }
  .ox-shortcuts-clear:hover { background: dt('oxshortcuts.search.clearHoverBackground'); }
  .ox-shortcuts-body { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
  .ox-shortcuts-list-long .ox-shortcuts-body { columns: dt('oxshortcuts.columns.count') dt('oxshortcuts.columns.width'); column-gap: dt('oxshortcuts.columns.gap'); }
  .ox-shortcuts-section { break-inside: avoid; margin-bottom: 0.75rem; }
  .ox-shortcuts-group {
    margin: 0 0 0.25rem;
    color: dt('oxshortcuts.group.color');
    font-size: dt('oxshortcuts.group.fontSize');
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .ox-shortcuts-rows { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: dt('oxshortcuts.row.gap'); align-items: center; margin: 0; }
  .ox-shortcuts-keys { display: flex; gap: 0.125rem; margin: 0; }
  .ox-shortcuts-label { margin: 0; overflow: hidden; color: dt('oxshortcuts.label.color'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-shortcuts-empty { margin: 0; color: dt('oxshortcuts.label.color'); }
`;

const classes = {
  root: 'ox-shortcuts p-component',
  trigger: 'ox-shortcuts-trigger',
  panel: ({ long, help }: { long: boolean; help: boolean }) => ['ox-shortcuts-panel', { 'ox-shortcuts-panel-long': long, 'ox-shortcuts-panel-help': help }],
  actions: 'ox-shortcuts-actions',
  action: 'ox-shortcuts-action',
  list: ({ long }: { long: boolean }) => ['ox-shortcuts-list p-component', { 'ox-shortcuts-list-long': long }],
  head: 'ox-shortcuts-head',
  title: 'ox-shortcuts-title',
  search: 'ox-shortcuts-search',
  clear: 'ox-shortcuts-clear',
  body: 'ox-shortcuts-body',
  section: 'ox-shortcuts-section',
  group: 'ox-shortcuts-group',
  rows: 'ox-shortcuts-rows',
  keys: 'ox-shortcuts-keys',
  label: 'ox-shortcuts-label',
  empty: 'ox-shortcuts-empty',
};

@Injectable()
export class ShortcutsStyle extends OxStyle {
  override name = 'oxshortcuts';
  override tokens = shortcutsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ShortcutsClasses {
  root = 'ox-shortcuts',
  trigger = 'ox-shortcuts-trigger',
  panel = 'ox-shortcuts-panel',
  actions = 'ox-shortcuts-actions',
  list = 'ox-shortcuts-list',
  head = 'ox-shortcuts-head',
  title = 'ox-shortcuts-title',
  search = 'ox-shortcuts-search',
  clear = 'ox-shortcuts-clear',
  body = 'ox-shortcuts-body',
  section = 'ox-shortcuts-section',
  group = 'ox-shortcuts-group',
  rows = 'ox-shortcuts-rows',
  keys = 'ox-shortcuts-keys',
  label = 'ox-shortcuts-label',
  empty = 'ox-shortcuts-empty',
}
