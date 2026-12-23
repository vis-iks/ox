import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { ICON_PICKER_COLUMNS } from './icon-picker-model';
import { iconPickerTokens } from './icon-picker-tokens';

/** The CSS of `ox-icon-picker`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-icon-picker { display: block; }
  .ox-icon-picker-compact { display: inline-block; }
  /* The field of p-select, with the picked icon in front of its name. */
  .ox-icon-picker-field {
    display: flex;
    align-items: stretch;
    box-sizing: border-box;
    width: 100%;
    max-width: dt('oxiconpicker.maxWidth');
    border: 1px solid dt('oxiconpicker.field.borderColor');
    border-radius: dt('oxiconpicker.field.borderRadius');
    background: dt('oxiconpicker.field.background');
    box-shadow: dt('oxiconpicker.field.shadow');
    color: dt('oxiconpicker.field.color');
    outline-color: transparent;
    transition: border-color dt('oxiconpicker.field.transitionDuration'), outline-color dt('oxiconpicker.field.transitionDuration'), box-shadow dt('oxiconpicker.field.transitionDuration');
  }
  .ox-icon-picker-field:hover { border-color: dt('oxiconpicker.field.hoverBorderColor'); }
  .ox-icon-picker-field.ox-icon-picker-field-open,
  .ox-icon-picker-field:has(.ox-icon-picker-trigger:focus-visible) {
    border-color: dt('oxiconpicker.field.focusBorderColor');
    box-shadow: dt('oxiconpicker.field.focusRing.shadow');
    outline: dt('oxiconpicker.field.focusRing.width') dt('oxiconpicker.field.focusRing.style') dt('oxiconpicker.field.focusRing.color');
    outline-offset: dt('oxiconpicker.field.focusRing.offset');
  }
  .ox-icon-picker-invalid .ox-icon-picker-field { border-color: dt('oxiconpicker.field.invalidBorderColor'); }
  .ox-icon-picker-field:has(.ox-icon-picker-trigger:disabled) { border-color: dt('oxiconpicker.field.borderColor'); background: dt('oxiconpicker.field.disabledBackground'); color: dt('oxiconpicker.field.disabledColor'); }
  .ox-icon-picker-trigger {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: dt('oxiconpicker.field.gap');
    min-width: 0;
    padding: dt('oxiconpicker.field.paddingY') 0 dt('oxiconpicker.field.paddingY') dt('oxiconpicker.field.paddingX');
    border: 0;
    outline: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-icon-picker-trigger:disabled { cursor: default; }
  .ox-icon-picker-field-compact { width: auto; }
  .ox-icon-picker-field-compact .ox-icon-picker-trigger { justify-content: center; padding: dt('oxiconpicker.field.paddingY'); }
  .ox-icon-picker-preview { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 1.5rem; height: 1lh; }
  .ox-icon-picker-preview-placeholder,
  .ox-icon-picker-name-empty { color: dt('oxiconpicker.field.placeholderColor'); }
  .ox-icon-picker-name { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-icon-picker-chevron,
  .ox-icon-picker-clear {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: none;
    color: dt('oxiconpicker.field.iconColor');
  }
  .ox-icon-picker-chevron { width: dt('oxiconpicker.field.dropdownWidth'); pointer-events: none; }
  .ox-icon-picker-clear { width: 1.5rem; border-radius: dt('oxiconpicker.tile.borderRadius'); outline-color: transparent; cursor: pointer; }
  .ox-icon-picker-clear:hover { color: dt('oxiconpicker.field.color'); }
  .ox-icon-picker-panel { display: flex; flex-direction: column; gap: dt('oxiconpicker.panel.gap'); width: min(dt('oxiconpicker.panel.width'), 80vw); }
  .ox-icon-picker-sets .p-selectbutton { display: flex; width: 100%; }
  .ox-icon-picker-sets .p-togglebutton { flex: 1 1 0; justify-content: center; }
  .ox-icon-picker-search.p-inputtext { width: 100%; }
  .ox-icon-picker-scroll { display: flex; flex-direction: column; gap: dt('oxiconpicker.panel.gap'); max-height: dt('oxiconpicker.grid.maxHeight'); overflow-y: auto; scrollbar-width: thin; }
  .ox-icon-picker-scroll:empty { display: none; }
  .ox-icon-picker-group { display: flex; flex-direction: column; gap: 0.25rem; }
  .ox-icon-picker-group-label { color: dt('oxiconpicker.group.color'); font-size: dt('oxiconpicker.group.fontSize'); font-weight: dt('oxiconpicker.group.fontWeight'); }
  .ox-icon-picker-grid { display: grid; grid-template-columns: repeat(${ICON_PICKER_COLUMNS}, minmax(0, 1fr)); gap: dt('oxiconpicker.grid.gap'); }
  /* A tile has the states of an option in a list. */
  .ox-icon-picker-tile {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    border-radius: dt('oxiconpicker.tile.borderRadius');
    background: none;
    color: dt('oxiconpicker.tile.color');
    font: inherit;
    font-size: 0.75rem;
    overflow: hidden;
    transition: background dt('oxiconpicker.field.transitionDuration'), color dt('oxiconpicker.field.transitionDuration');
    cursor: pointer;
  }
  .ox-icon-picker-tile-active { background: dt('oxiconpicker.tile.activeBackground'); color: dt('oxiconpicker.tile.activeColor'); }
  .ox-icon-picker-tile-selected { background: dt('oxiconpicker.tile.selectedBackground'); color: dt('oxiconpicker.tile.selectedColor'); }
  .ox-icon-picker-tile-selected.ox-icon-picker-tile-active { background: dt('oxiconpicker.tile.selectedActiveBackground'); color: dt('oxiconpicker.tile.selectedActiveColor'); }
  /* How many icons there are is only spoken; that none match, or that they are on their way, is shown in the grid's place. */
  .ox-icon-picker-hint { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .ox-icon-picker-hint-shown { position: static; width: auto; height: auto; padding: 2rem 1rem; clip-path: none; color: dt('oxiconpicker.text.mutedColor'); text-align: center; white-space: normal; }
  .ox-icon-picker-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 1lh; color: dt('oxiconpicker.text.mutedColor'); font-size: dt('oxiconpicker.text.fontSize'); }
  .ox-icon-picker-footer-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-icon-picker-remove { flex: none; padding: 0; border: 0; border-radius: dt('oxiconpicker.tile.borderRadius'); outline-color: transparent; background: none; color: inherit; font: inherit; cursor: pointer; }
  .ox-icon-picker-remove:hover { color: dt('oxiconpicker.tile.color'); text-decoration: underline; }
  .ox-icon-picker-clear:focus-visible,
  .ox-icon-picker-remove:focus-visible {
    box-shadow: dt('oxiconpicker.button.focusRing.shadow');
    outline: dt('oxiconpicker.button.focusRing.width') dt('oxiconpicker.button.focusRing.style') dt('oxiconpicker.button.focusRing.color');
    outline-offset: dt('oxiconpicker.button.focusRing.offset');
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-icon-picker-field, .ox-icon-picker-tile { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { compact(): boolean; invalid(): boolean | undefined } }) => ['ox-icon-picker p-component', { 'ox-icon-picker-compact': instance.compact(), 'ox-icon-picker-invalid': instance.invalid() }],
  field: ({ compact, open }: { compact: boolean; open: boolean }) => ['ox-icon-picker-field', { 'ox-icon-picker-field-compact': compact, 'ox-icon-picker-field-open': open }],
  trigger: 'ox-icon-picker-trigger',
  preview: ({ placeholder }: { placeholder: boolean }) => ['ox-icon-picker-preview', { 'ox-icon-picker-preview-placeholder': placeholder }],
  name: ({ empty }: { empty: boolean }) => ['ox-icon-picker-name', { 'ox-icon-picker-name-empty': empty }],
  chevron: 'ox-icon-picker-chevron',
  clear: 'ox-icon-picker-clear',
  panel: 'ox-icon-picker-panel',
  sets: 'ox-icon-picker-sets',
  search: 'ox-icon-picker-search',
  hint: ({ shown }: { shown: boolean }) => ['ox-icon-picker-hint', { 'ox-icon-picker-hint-shown': shown }],
  scroll: 'ox-icon-picker-scroll',
  group: 'ox-icon-picker-group',
  groupLabel: 'ox-icon-picker-group-label',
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
  search = 'ox-icon-picker-search',
  hint = 'ox-icon-picker-hint',
  scroll = 'ox-icon-picker-scroll',
  group = 'ox-icon-picker-group',
  groupLabel = 'ox-icon-picker-group-label',
  grid = 'ox-icon-picker-grid',
  tile = 'ox-icon-picker-tile',
  footer = 'ox-icon-picker-footer',
  footerName = 'ox-icon-picker-footer-name',
  remove = 'ox-icon-picker-remove',
}
