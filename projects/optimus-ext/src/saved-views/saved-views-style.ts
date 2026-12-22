import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { savedViewsTokens } from './saved-views-tokens';

/** The CSS of `ox-saved-views`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-saved-views { display: inline-flex; }
  .ox-saved-views-panel {
    display: flex;
    flex-direction: column;
    gap: dt('oxsavedviews.panel.gap');
    width: min(dt('oxsavedviews.panel.width'), 80vw);
  }
  .ox-saved-views-title { margin: 0; font-size: dt('oxsavedviews.title.font.size'); }
  .ox-saved-views-list {
    display: flex;
    flex-direction: column;
    gap: dt('oxsavedviews.list.gap');
    max-height: dt('oxsavedviews.list.max.height');
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }
  .ox-saved-views-item { display: flex; align-items: center; gap: 0.25rem; }
  .ox-saved-views-pick {
    display: flex;
    flex: 1;
    align-items: center;
    gap: dt('oxsavedviews.item.gap');
    min-width: 0;
    padding: dt('oxsavedviews.item.padding');
    border: 0;
    border-radius: dt('oxsavedviews.item.border.radius');
    background: none;
    color: dt('oxsavedviews.item.color');
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-saved-views-pick:hover { background: dt('oxsavedviews.item.hover.background'); }
  .ox-saved-views-pick:focus-visible { outline: 2px solid dt('oxsavedviews.item.focus.ring.color'); outline-offset: -1px; }
  .ox-saved-views-item-active .ox-saved-views-pick {
    background: dt('oxsavedviews.item.active.background');
    color: dt('oxsavedviews.item.active.color');
  }
  .ox-saved-views-check { width: 0.875rem; font-size: 0.75rem; }
  .ox-saved-views-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-saved-views-builtin,
  .ox-saved-views-empty,
  .ox-saved-views-hint,
  .ox-saved-views-label {
    color: dt('oxsavedviews.muted.color');
    font-size: dt('oxsavedviews.muted.font.size');
  }
  .ox-saved-views-save {
    display: flex;
    flex-direction: column;
    gap: dt('oxsavedviews.save.gap');
    padding-top: dt('oxsavedviews.save.padding.top');
    border-top: 1px solid dt('oxsavedviews.save.border.color');
  }
  .ox-saved-views-save-row { display: flex; gap: 0.375rem; }
  .ox-saved-views-input { flex: 1; min-width: 0; }
`;

const classes = {
  root: 'ox-saved-views p-component',
  trigger: 'ox-saved-views-trigger',
  panel: 'ox-saved-views-panel',
  title: 'ox-saved-views-title',
  list: 'ox-saved-views-list',
  item: ({ active }: { active?: boolean }) => ['ox-saved-views-item', { 'ox-saved-views-item-active': active }],
  pick: 'ox-saved-views-pick',
  check: 'ox-saved-views-check',
  name: 'ox-saved-views-name',
  builtIn: 'ox-saved-views-builtin',
  empty: 'ox-saved-views-empty',
  input: 'ox-saved-views-input',
  save: 'ox-saved-views-save',
  saveRow: 'ox-saved-views-save-row',
  label: 'ox-saved-views-label',
  hint: 'ox-saved-views-hint',
};

@Injectable()
export class SavedViewsStyle extends OxStyle {
  override name = 'oxsavedviews';
  override tokens = savedViewsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SavedViewsClasses {
  root = 'ox-saved-views',
  trigger = 'ox-saved-views-trigger',
  panel = 'ox-saved-views-panel',
  title = 'ox-saved-views-title',
  list = 'ox-saved-views-list',
  item = 'ox-saved-views-item',
  pick = 'ox-saved-views-pick',
  check = 'ox-saved-views-check',
  name = 'ox-saved-views-name',
  builtIn = 'ox-saved-views-builtin',
  empty = 'ox-saved-views-empty',
  input = 'ox-saved-views-input',
  save = 'ox-saved-views-save',
  saveRow = 'ox-saved-views-save-row',
  label = 'ox-saved-views-label',
  hint = 'ox-saved-views-hint',
}
