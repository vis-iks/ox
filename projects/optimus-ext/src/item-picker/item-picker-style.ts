import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { itemPickerTokens } from './item-picker-tokens';

/** The CSS of `ox-item-picker`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-item-picker { display: inline-flex; }
  .ox-item-picker, .ox-item-picker > p-button { min-width: 0; max-width: 100%; }
  .ox-item-picker-value.p-button { gap: dt('oxitempicker.gap'); min-width: 0; max-width: 100%; padding: dt('oxitempicker.value.padding'); color: inherit; font-weight: inherit; text-align: start; }
  .ox-item-picker-panel { width: min(dt('oxitempicker.width'), calc(100vw - 1rem)); }
  .ox-item-picker-panel .p-popover-content { padding: 0; }
  .ox-item-picker-panel .p-listbox { border: 0 none; background: transparent; box-shadow: none; }
  .ox-item-picker-item { display: flex; flex: 1; align-items: center; gap: dt('oxitempicker.gap'); min-width: 0; }
  .ox-item-picker-dot { flex: none; width: dt('oxitempicker.dot.size'); height: dt('oxitempicker.dot.size'); border-radius: 50%; }
  .ox-item-picker-text { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
  .ox-item-picker-detail { color: dt('oxitempicker.detail.color'); font-size: dt('oxitempicker.detail.font.size'); }
  .p-listbox-option-selected .ox-item-picker-detail { color: inherit; }
  .ox-item-picker-footer { padding: dt('oxitempicker.footer.padding'); border-top: 1px solid dt('oxitempicker.footer.border.color'); }
  .ox-item-picker-footer .p-button { justify-content: flex-start; width: 100%; overflow-wrap: anywhere; text-align: start; }
`;

const classes = {
  root: 'ox-item-picker p-component',
  value: 'ox-item-picker-value',
  panel: 'ox-item-picker-panel',
  item: 'ox-item-picker-item',
  dot: 'ox-item-picker-dot',
  text: 'ox-item-picker-text',
  detail: 'ox-item-picker-detail',
  footer: 'ox-item-picker-footer',
};

@Injectable()
export class ItemPickerStyle extends OxStyle {
  override name = 'oxitempicker';
  override tokens = itemPickerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ItemPickerClasses {
  root = 'ox-item-picker',
  value = 'ox-item-picker-value',
  panel = 'ox-item-picker-panel',
  item = 'ox-item-picker-item',
  dot = 'ox-item-picker-dot',
  text = 'ox-item-picker-text',
  detail = 'ox-item-picker-detail',
  footer = 'ox-item-picker-footer',
}
