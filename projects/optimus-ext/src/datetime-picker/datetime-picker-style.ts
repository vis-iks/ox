import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { datetimePickerTokens } from './datetime-picker-tokens';

/** The CSS of `ox-datetime-picker`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-datetime-picker { display: inline-block; min-width: dt('oxdatetimepicker.root.minWidth'); max-width: 100%; }
  .ox-datetime-picker-trigger {
    display: flex;
    align-items: center;
    gap: dt('oxdatetimepicker.trigger.gap');
    width: 100%;
    min-height: dt('oxdatetimepicker.trigger.minHeight');
    padding: dt('oxdatetimepicker.trigger.padding');
    border: 1px solid dt('oxdatetimepicker.trigger.borderColor');
    border-radius: dt('oxdatetimepicker.trigger.borderRadius');
    background: dt('oxdatetimepicker.trigger.background');
    color: dt('oxdatetimepicker.trigger.color');
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-datetime-picker-trigger:hover:not(:disabled) { border-color: dt('oxdatetimepicker.trigger.hoverBorderColor'); }
  .ox-datetime-picker-trigger:focus-visible {
    outline: dt('oxdatetimepicker.trigger.focusRing.width') dt('oxdatetimepicker.trigger.focusRing.style') dt('oxdatetimepicker.trigger.focusRing.color');
    outline-offset: dt('oxdatetimepicker.trigger.focusRing.offset');
  }
  .ox-datetime-picker-trigger:disabled { opacity: 0.6; cursor: default; }
  .ox-datetime-picker-invalid .ox-datetime-picker-trigger { border-color: dt('oxdatetimepicker.trigger.invalidBorderColor'); }
  .ox-datetime-picker-placeholder { color: dt('oxdatetimepicker.trigger.placeholderColor'); }
  .ox-datetime-picker-value { font-variant-numeric: tabular-nums; }
  .ox-datetime-picker-panel { display: flex; flex-direction: column; gap: dt('oxdatetimepicker.panel.gap'); }
  .ox-datetime-picker-body { display: flex; gap: dt('oxdatetimepicker.panel.bodyGap'); }
  .ox-datetime-picker-time {
    display: flex;
    gap: 0.25rem;
    padding-inline-start: dt('oxdatetimepicker.panel.bodyGap');
    border-inline-start: 1px solid dt('oxdatetimepicker.panel.borderColor');
  }
  .ox-datetime-picker-list {
    display: flex;
    flex-direction: column;
    gap: dt('oxdatetimepicker.list.gap');
    width: dt('oxdatetimepicker.list.width');
    max-height: dt('oxdatetimepicker.list.maxHeight');
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .ox-datetime-picker-item {
    flex: 0 0 auto;
    height: dt('oxdatetimepicker.item.height');
    border: 0;
    border-radius: dt('oxdatetimepicker.item.borderRadius');
    background: transparent;
    color: dt('oxdatetimepicker.item.color');
    font: inherit;
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }
  .ox-datetime-picker-item:hover { background: dt('oxdatetimepicker.item.hoverBackground'); }
  .ox-datetime-picker-item:focus-visible { outline: 2px solid dt('oxdatetimepicker.item.selectedBackground'); outline-offset: -2px; }
  .ox-datetime-picker-item-selected,
  .ox-datetime-picker-item-selected:hover { background: dt('oxdatetimepicker.item.selectedBackground'); color: dt('oxdatetimepicker.item.selectedColor'); font-weight: 600; }
  .ox-datetime-picker-item-blocked { opacity: dt('oxdatetimepicker.item.blockedOpacity'); cursor: default; }
  .ox-datetime-picker-item-blocked:hover { background: transparent; }
  .ox-datetime-picker-foot {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding-top: 0.5rem;
    border-top: 1px solid dt('oxdatetimepicker.panel.borderColor');
  }
  .ox-datetime-picker-spacer { flex: 1 1 auto; }
`;

const classes = {
  root: ({ instance }: { instance: { invalid(): boolean | undefined } }) => ['ox-datetime-picker p-component', { 'ox-datetime-picker-invalid': instance.invalid() }],
  trigger: 'ox-datetime-picker-trigger',
  value: 'ox-datetime-picker-value',
  placeholder: 'ox-datetime-picker-placeholder',
  panel: 'ox-datetime-picker-panel',
  body: 'ox-datetime-picker-body',
  time: 'ox-datetime-picker-time',
  list: 'ox-datetime-picker-list',
  item: ({ on, blocked }: { on: boolean; blocked: boolean }) => ['ox-datetime-picker-item', { 'ox-datetime-picker-item-selected': on, 'ox-datetime-picker-item-blocked': blocked }],
  foot: 'ox-datetime-picker-foot',
  spacer: 'ox-datetime-picker-spacer',
};

@Injectable()
export class DatetimePickerStyle extends OxStyle {
  override name = 'oxdatetimepicker';
  override tokens = datetimePickerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DatetimePickerClasses {
  root = 'ox-datetime-picker',
  trigger = 'ox-datetime-picker-trigger',
  value = 'ox-datetime-picker-value',
  placeholder = 'ox-datetime-picker-placeholder',
  panel = 'ox-datetime-picker-panel',
  body = 'ox-datetime-picker-body',
  time = 'ox-datetime-picker-time',
  list = 'ox-datetime-picker-list',
  item = 'ox-datetime-picker-item',
  foot = 'ox-datetime-picker-foot',
  spacer = 'ox-datetime-picker-spacer',
}
