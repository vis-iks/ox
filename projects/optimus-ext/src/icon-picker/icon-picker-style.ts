import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { ICON_PICKER_COLUMNS } from './icon-picker-model';
import { iconPickerTokens } from './icon-picker-tokens';

/** The CSS of `ox-icon-picker`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-icon-picker { display: block; }
  .ox-icon-picker-compact { display: inline-block; }
  .ox-icon-picker-field { position: relative; display: flex; align-items: center; width: 100%; max-width: dt('oxiconpicker.root.maxWidth'); }
  .ox-icon-picker-field-compact { width: dt('oxiconpicker.trigger.height'); }
  .ox-icon-picker-trigger {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    height: dt('oxiconpicker.trigger.height');
    padding: 0 3.25rem 0 0.1875rem;
    border: 1px solid dt('oxiconpicker.trigger.borderColor');
    border-radius: dt('oxiconpicker.trigger.borderRadius');
    background: dt('oxiconpicker.trigger.background');
    color: dt('oxiconpicker.trigger.color');
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-icon-picker-field-compact .ox-icon-picker-trigger { justify-content: center; width: dt('oxiconpicker.trigger.height'); padding: 0; }
  .ox-icon-picker-trigger:hover:not(:disabled) { border-color: dt('oxiconpicker.trigger.hoverBorderColor'); }
  .ox-icon-picker-trigger:focus-visible {
    outline: dt('oxiconpicker.trigger.focusRing.width') dt('oxiconpicker.trigger.focusRing.style') dt('oxiconpicker.trigger.focusRing.color');
    outline-offset: dt('oxiconpicker.trigger.focusRing.offset');
  }
  .ox-icon-picker-trigger:disabled { opacity: 0.6; cursor: default; }
  .ox-icon-picker-invalid .ox-icon-picker-trigger { border-color: dt('oxiconpicker.trigger.invalidBorderColor'); }
  .ox-icon-picker-preview {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxiconpicker.preview.size');
    height: dt('oxiconpicker.preview.size');
    border-radius: 50%;
    background: dt('oxiconpicker.preview.background');
    color: dt('oxiconpicker.preview.color');
  }
  .ox-icon-picker-preview-empty { border: 1px dashed dt('oxiconpicker.preview.mutedColor'); background: none; color: dt('oxiconpicker.preview.mutedColor'); font-size: 0.75rem; }
  .ox-icon-picker-preview-placeholder { background: none; color: dt('oxiconpicker.preview.mutedColor'); }
  .ox-icon-picker-field-compact .ox-icon-picker-preview { background: none; }
  .ox-icon-picker-field-compact .ox-icon-picker-preview-empty { border: 0; }
  .ox-icon-picker-name {
    flex: 1 1 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: dt('oxiconpicker.text.monoFontFamily');
    font-size: 0.8125rem;
  }
  .ox-icon-picker-name-empty { font-family: inherit; color: dt('oxiconpicker.text.mutedColor'); }
  .ox-icon-picker-chevron { position: absolute; inset-inline-end: 0.625rem; font-size: 0.75rem; color: dt('oxiconpicker.text.mutedColor'); pointer-events: none; }
  .ox-icon-picker-clear {
    position: absolute;
    inset-inline-end: 1.75rem;
    display: inline-flex;
    padding: 0.25rem;
    border: 0;
    border-radius: 50%;
    background: none;
    color: dt('oxiconpicker.text.mutedColor');
    font-size: 0.75rem;
    cursor: pointer;
  }
  .ox-icon-picker-clear:hover { background: dt('oxiconpicker.tile.activeBackground'); color: dt('oxiconpicker.tile.color'); }
  .ox-icon-picker-panel { display: flex; flex-direction: column; gap: dt('oxiconpicker.panel.gap'); width: dt('oxiconpicker.panel.width'); }
  .ox-icon-picker-sets .p-selectbutton { display: flex; width: 100%; }
  .ox-icon-picker-sets .p-togglebutton { flex: 1 1 0; justify-content: center; }
  .ox-icon-picker-hint,
  .ox-icon-picker-footer { margin: 0; font-size: 0.75rem; color: dt('oxiconpicker.text.mutedColor'); }
  .ox-icon-picker-footer {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 1.25rem;
    padding-top: 0.375rem;
    border-top: 1px solid dt('oxiconpicker.panel.borderColor');
    font-family: dt('oxiconpicker.text.monoFontFamily');
  }
  .ox-icon-picker-footer-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-icon-picker-grid {
    display: grid;
    grid-template-columns: repeat(${ICON_PICKER_COLUMNS}, dt('oxiconpicker.tile.size'));
    gap: dt('oxiconpicker.grid.gap');
    max-height: dt('oxiconpicker.grid.maxHeight');
    overflow-y: auto;
  }
  .ox-icon-picker-tile {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: dt('oxiconpicker.tile.size');
    height: dt('oxiconpicker.tile.size');
    padding: 0;
    border: 1px solid transparent;
    border-radius: dt('oxiconpicker.tile.borderRadius');
    background: none;
    color: dt('oxiconpicker.tile.color');
    font-size: 0.625rem;
    cursor: pointer;
  }
  .ox-icon-picker-tile-active { background: dt('oxiconpicker.tile.activeBackground'); }
  .ox-icon-picker-tile-selected { border-color: dt('oxiconpicker.tile.selectedColor'); color: dt('oxiconpicker.tile.selectedColor'); }
  .ox-icon-picker-remove {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    margin-inline-start: auto;
    padding: 0.125rem 0.25rem;
    border: 0;
    border-radius: dt('oxiconpicker.tile.borderRadius');
    background: none;
    color: dt('oxiconpicker.text.mutedColor');
    font: inherit;
    font-size: 0.75rem;
    cursor: pointer;
  }
  .ox-icon-picker-remove:hover { background: dt('oxiconpicker.tile.activeBackground'); color: dt('oxiconpicker.tile.color'); }
  .ox-icon-picker-remove:focus-visible {
    outline: dt('oxiconpicker.trigger.focusRing.width') dt('oxiconpicker.trigger.focusRing.style') dt('oxiconpicker.trigger.focusRing.color');
    outline-offset: dt('oxiconpicker.trigger.focusRing.offset');
  }
`;

const classes = {
  root: ({ instance }: { instance: { compact(): boolean; invalid(): boolean | undefined } }) => ['ox-icon-picker p-component', { 'ox-icon-picker-compact': instance.compact(), 'ox-icon-picker-invalid': instance.invalid() }],
  field: ({ compact }: { compact: boolean }) => ['ox-icon-picker-field', { 'ox-icon-picker-field-compact': compact }],
  trigger: 'ox-icon-picker-trigger',
  preview: ({ empty, placeholder }: { empty: boolean; placeholder: boolean }) => ['ox-icon-picker-preview', { 'ox-icon-picker-preview-empty': empty, 'ox-icon-picker-preview-placeholder': placeholder }],
  name: ({ empty }: { empty: boolean }) => ['ox-icon-picker-name', { 'ox-icon-picker-name-empty': empty }],
  chevron: 'ox-icon-picker-chevron',
  clear: 'ox-icon-picker-clear',
  panel: 'ox-icon-picker-panel',
  sets: 'ox-icon-picker-sets',
  hint: 'ox-icon-picker-hint',
  grid: 'ox-icon-picker-grid',
  tile: ({ selected, active }: { selected: boolean; active: boolean }) => ['ox-icon-picker-tile', { 'ox-icon-picker-tile-selected': selected, 'ox-icon-picker-tile-active': active }],
  footer: 'ox-icon-picker-footer',
  footerName: 'ox-icon-picker-footer-name',
  remove: 'ox-icon-picker-remove',
};

@Injectable()
export class IconPickerStyle extends OxStyle {
  override name = 'oxiconpicker';
  override tokens = iconPickerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum IconPickerClasses {
  root = 'ox-icon-picker',
  field = 'ox-icon-picker-field',
  trigger = 'ox-icon-picker-trigger',
  preview = 'ox-icon-picker-preview',
  name = 'ox-icon-picker-name',
  chevron = 'ox-icon-picker-chevron',
  clear = 'ox-icon-picker-clear',
  panel = 'ox-icon-picker-panel',
  sets = 'ox-icon-picker-sets',
  hint = 'ox-icon-picker-hint',
  grid = 'ox-icon-picker-grid',
  tile = 'ox-icon-picker-tile',
  footer = 'ox-icon-picker-footer',
  footerName = 'ox-icon-picker-footer-name',
  remove = 'ox-icon-picker-remove',
}
