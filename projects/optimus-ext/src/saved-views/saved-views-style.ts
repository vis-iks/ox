import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { savedViewsTokens } from './saved-views-tokens';

/** The CSS of `ox-saved-views`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-saved-views { display: inline-flex; max-width: 100%; }
  .ox-saved-views-trigger { max-width: 100%; }
  .ox-saved-views-current { overflow: hidden; font-weight: dt('oxsavedviews.trigger.font.weight'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-saved-views-panel { display: flex; flex-direction: column; width: min(dt('oxsavedviews.panel.width'), 80vw); }
  /* The options of p-select, a row wide, with the actions on top of the row they are for. */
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
  .ox-saved-views-item {
    display: flex;
    flex: none;
    align-items: center;
    border-radius: dt('oxsavedviews.item.border.radius');
    color: dt('oxsavedviews.item.color');
    transition: background dt('oxsavedviews.transition.duration'), color dt('oxsavedviews.transition.duration');
  }
  .ox-saved-views-item:not(.ox-saved-views-item-renaming):hover { background: dt('oxsavedviews.item.hover.background'); color: dt('oxsavedviews.item.hover.color'); }
  .ox-saved-views-item.ox-saved-views-item-active { background: dt('oxsavedviews.item.active.background'); color: dt('oxsavedviews.item.active.color'); }
  .ox-saved-views-item.ox-saved-views-item-active:hover { background: dt('oxsavedviews.item.active.hover.background'); color: dt('oxsavedviews.item.active.hover.color'); }
  .ox-saved-views-item-active .ox-saved-views-builtin,
  .ox-saved-views-item-active .p-button.p-button { color: inherit; }
  .ox-saved-views-pick,
  .ox-saved-views-restore {
    display: flex;
    flex: 1;
    align-items: center;
    gap: dt('oxsavedviews.item.gap');
    min-width: 0;
    padding: dt('oxsavedviews.item.padding');
    border: 0;
    border-radius: inherit;
    outline-color: transparent;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-saved-views-pick:focus-visible,
  .ox-saved-views-restore:focus-visible {
    box-shadow: dt('oxsavedviews.item.focus.ring.shadow');
    outline: dt('oxsavedviews.item.focus.ring.width') dt('oxsavedviews.item.focus.ring.style') dt('oxsavedviews.item.focus.ring.color');
    outline-offset: -1px;
  }
  .ox-saved-views-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-saved-views-actions { display: inline-flex; flex: none; padding-inline-end: 0.25rem; }
  .ox-saved-views-actions .p-button.p-button-icon-only { width: dt('oxsavedviews.action.size'); height: dt('oxsavedviews.action.size'); padding: 0; }
  .ox-saved-views-builtin,
  .ox-saved-views-empty,
  .ox-saved-views-hint,
  .ox-saved-views-label {
    color: dt('oxsavedviews.muted.color');
    font-size: dt('oxsavedviews.muted.font.size');
  }
  .ox-saved-views-empty { padding: dt('oxsavedviews.item.padding'); }
  .ox-saved-views-save {
    display: flex;
    flex-direction: column;
    gap: dt('oxsavedviews.save.gap');
    margin-top: dt('oxsavedviews.save.margin.top');
    padding-top: dt('oxsavedviews.save.margin.top');
    border-top: 1px solid dt('oxsavedviews.save.border.color');
  }
  .ox-saved-views-save-row { display: flex; gap: 0.5rem; }
  .ox-saved-views-input { flex: 1; min-width: 0; }
  .ox-saved-views-restore {
    flex: none;
    margin-top: 0.5rem;
    border-radius: dt('oxsavedviews.item.border.radius');
    color: dt('oxsavedviews.item.color');
  }
  .ox-saved-views-restore:hover { background: dt('oxsavedviews.item.hover.background'); color: dt('oxsavedviews.item.hover.color'); }
  .ox-saved-views-restore .pi { color: dt('oxsavedviews.muted.color'); }
`;

const classes = {
  root: 'ox-saved-views p-component',
  trigger: 'ox-saved-views-trigger',
  current: 'ox-saved-views-current',
  panel: 'ox-saved-views-panel',
  list: 'ox-saved-views-list',
  item: ({ active, renaming }: { active?: boolean; renaming?: boolean }) => ['ox-saved-views-item', { 'ox-saved-views-item-active': active, 'ox-saved-views-item-renaming': renaming }],
  pick: 'ox-saved-views-pick',
  name: 'ox-saved-views-name',
  builtIn: 'ox-saved-views-builtin',
  actions: 'ox-saved-views-actions',
  empty: 'ox-saved-views-empty',
  input: 'ox-saved-views-input',
  save: 'ox-saved-views-save',
  saveRow: 'ox-saved-views-save-row',
  label: 'ox-saved-views-label',
  hint: 'ox-saved-views-hint',
  restore: 'ox-saved-views-restore',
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
  current = 'ox-saved-views-current',
  panel = 'ox-saved-views-panel',
  list = 'ox-saved-views-list',
  item = 'ox-saved-views-item',
  pick = 'ox-saved-views-pick',
  name = 'ox-saved-views-name',
  builtIn = 'ox-saved-views-builtin',
  actions = 'ox-saved-views-actions',
  empty = 'ox-saved-views-empty',
  input = 'ox-saved-views-input',
  save = 'ox-saved-views-save',
  saveRow = 'ox-saved-views-save-row',
  label = 'ox-saved-views-label',
  hint = 'ox-saved-views-hint',
  restore = 'ox-saved-views-restore',
}
