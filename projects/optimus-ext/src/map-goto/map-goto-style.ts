import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapGotoTokens } from './map-goto-tokens';

/** The CSS of `ox-map-goto`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-goto { position: relative; display: flex; flex-direction: column; gap: dt('oxmapgoto.root.gap'); width: dt('oxmapgoto.root.width'); max-width: 100%; pointer-events: none; }
  .ox-map-goto-field {
    display: flex;
    box-sizing: border-box;
    align-items: center;
    gap: 0.25rem;
    padding: dt('oxmapgoto.field.padding');
    border: 1px solid dt('oxmapgoto.field.borderColor');
    border-radius: dt('oxmapgoto.field.borderRadius');
    background: dt('oxmapgoto.field.background');
    color: dt('oxmapgoto.field.color');
    box-shadow: dt('oxmapgoto.field.shadow');
    pointer-events: auto;
  }
  .ox-map-goto-field:focus-within { border-color: dt('oxmapgoto.field.focusBorderColor'); }
  .ox-map-goto-field[data-invalid] { border-color: dt('oxmapgoto.message.errorColor'); }
  .ox-map-goto-icon { flex: none; padding-left: 0.5rem; color: dt('oxmapgoto.field.iconColor'); }
  .ox-map-goto-input.p-inputtext { flex: 1 1 auto; min-width: 0; border: 0; background: transparent; box-shadow: none; outline: 0; }
  .ox-map-goto-button.p-button { flex: none; width: dt('oxmapgoto.button.size'); height: dt('oxmapgoto.button.size'); padding: 0; border-radius: dt('oxmapgoto.button.borderRadius'); }
  .ox-map-goto-list {
    position: absolute;
    top: calc(100% + 0.25rem);
    right: 0;
    left: 0;
    z-index: 4;
    max-height: dt('oxmapgoto.list.maxHeight');
    margin: 0;
    padding: dt('oxmapgoto.list.padding');
    overflow: auto;
    border: 1px solid dt('oxmapgoto.field.borderColor');
    border-radius: dt('oxmapgoto.list.borderRadius');
    background: dt('oxmapgoto.field.background');
    box-shadow: dt('oxmapgoto.field.shadow');
    list-style: none;
    pointer-events: auto;
  }
  .ox-map-goto-option { display: flex; flex-direction: column; padding: dt('oxmapgoto.option.padding'); border-radius: dt('oxmapgoto.option.borderRadius'); cursor: pointer; }
  .ox-map-goto-option[aria-selected='true'] { background: dt('oxmapgoto.option.activeBackground'); color: dt('oxmapgoto.option.activeColor'); }
  .ox-map-goto-option-detail { color: dt('oxmapgoto.option.detailColor'); font-size: 0.75rem; }
  .ox-map-goto-message {
    align-self: flex-start;
    margin: 0;
    padding: 0.125rem 0.625rem;
    border-radius: dt('oxmapgoto.message.borderRadius');
    background: dt('oxmapgoto.field.background');
    box-shadow: dt('oxmapgoto.field.shadow');
    color: dt('oxmapgoto.message.color');
    font-size: dt('oxmapgoto.message.fontSize');
    pointer-events: auto;
  }
  .ox-map-goto-message[data-tone='error'] { color: dt('oxmapgoto.message.errorColor'); }
`;

const classes = {
  root: 'ox-map-goto',
  field: 'ox-map-goto-field',
  icon: 'ox-map-goto-icon',
  input: 'ox-map-goto-input',
  button: 'ox-map-goto-button',
  list: 'ox-map-goto-list',
  option: 'ox-map-goto-option',
  detail: 'ox-map-goto-option-detail',
  message: 'ox-map-goto-message',
};

@Injectable()
export class MapGotoStyle extends OxStyle {
  override name = 'oxmapgoto';
  override tokens = mapGotoTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapGotoClasses {
  root = 'ox-map-goto',
  field = 'ox-map-goto-field',
  icon = 'ox-map-goto-icon',
  input = 'ox-map-goto-input',
  button = 'ox-map-goto-button',
  list = 'ox-map-goto-list',
  option = 'ox-map-goto-option',
  detail = 'ox-map-goto-option-detail',
  message = 'ox-map-goto-message',
}
