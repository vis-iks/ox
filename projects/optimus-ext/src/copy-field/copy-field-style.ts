import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { copyFieldTokens } from './copy-field-tokens';

/** The CSS of `ox-copy-field`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-copy-field { display: block; position: relative; min-width: 0; }
  /* Two classes: the padding of p-inputtext can load after this. */
  .ox-copy-field .ox-copy-field-input {
    width: 100%;
    padding-inline-end: calc(var(--ox-copy-field-actions, 1) * dt('oxcopyfield.action.size') + (var(--ox-copy-field-actions, 1) - 1) * dt('oxcopyfield.action.gap') + 2 * dt('oxcopyfield.action.inset'));
    font-variant-numeric: tabular-nums;
    text-overflow: ellipsis;
  }
  .ox-copy-field-mono .ox-copy-field-input {
    font-family: dt('oxcopyfield.input.monoFontFamily');
    letter-spacing: dt('oxcopyfield.input.monoLetterSpacing');
  }
  .ox-copy-field-actions {
    position: absolute;
    top: 50%;
    inset-inline-end: dt('oxcopyfield.action.inset');
    display: inline-flex;
    align-items: center;
    gap: dt('oxcopyfield.action.gap');
    transform: translateY(-50%);
  }
  .ox-copy-field-action,
  .ox-copy-field-actions .p-button.p-button-icon-only {
    width: dt('oxcopyfield.action.size');
    height: dt('oxcopyfield.action.size');
    min-height: dt('oxcopyfield.action.size');
  }
  .ox-copy-field-open {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: dt('oxcopyfield.action.color');
    text-decoration: none;
  }
  .ox-copy-field-open:hover { background: dt('oxcopyfield.action.hoverBackground'); }
  .ox-copy-field-open:focus-visible {
    outline: dt('oxcopyfield.focusRing.width') dt('oxcopyfield.focusRing.style') dt('oxcopyfield.focusRing.color');
    outline-offset: dt('oxcopyfield.focusRing.offset');
  }
  .ox-copy-field-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

const classes = {
  root: ({ instance }: { instance: { mono(): boolean } }) => ['ox-copy-field p-component', { 'ox-copy-field-mono': instance.mono() }],
  input: 'ox-copy-field-input',
  actions: 'ox-copy-field-actions',
  action: 'ox-copy-field-action',
  open: 'ox-copy-field-action ox-copy-field-open',
  status: 'ox-copy-field-status',
};

@Injectable()
export class CopyFieldStyle extends OxStyle {
  override name = 'oxcopyfield';
  override tokens = copyFieldTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CopyFieldClasses {
  root = 'ox-copy-field',
  input = 'ox-copy-field-input',
  actions = 'ox-copy-field-actions',
  action = 'ox-copy-field-action',
  open = 'ox-copy-field-open',
  status = 'ox-copy-field-status',
}
