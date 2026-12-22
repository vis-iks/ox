import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { propertyEditorTokens } from './property-editor-tokens';

/** The CSS of `ox-property-editor`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-property-editor { display: flex; flex-direction: column; gap: dt('oxpropertyeditor.gap'); min-width: 0; }
  .ox-property-editor-field { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
  .ox-property-editor-field-inline { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .ox-property-editor-field-inline > .ox-property-editor-error,
  .ox-property-editor-field-inline > .ox-property-editor-hint { flex-basis: 100%; }
  .ox-property-editor-label { color: dt('oxpropertyeditor.label.color'); font-size: dt('oxpropertyeditor.label.fontSize'); font-weight: 500; }
  .ox-property-editor-field-inline > .ox-property-editor-label { font-weight: 400; }
  .ox-property-editor-required { margin-inline-start: 0.125rem; color: dt('oxpropertyeditor.error.color'); }
  .ox-property-editor-control { display: flex; align-items: center; gap: 0.375rem; }
  .ox-property-editor-control > :first-child { flex: 1; min-width: 0; }
  .ox-property-editor-control :is(.p-inputtext, .p-select, .p-datepicker, .p-inputnumber, textarea) { width: 100%; }
  .ox-property-editor-field-invalid .ox-property-editor-control :is(.p-inputtext, .p-select, textarea) { border-color: dt('oxpropertyeditor.error.color'); }
  .ox-property-editor-readonly { display: inline-flex; align-items: center; gap: 0.375rem; min-height: 2rem; color: dt('oxpropertyeditor.readonly.color'); font-family: dt('oxpropertyeditor.readonly.fontFamily'); font-size: dt('oxpropertyeditor.hint.fontSize'); }
  .ox-property-editor-readonly .pi { font-size: 0.75rem; }
  .ox-property-editor-error { display: flex; align-items: center; gap: 0.375rem; margin: 0; color: dt('oxpropertyeditor.error.color'); font-size: dt('oxpropertyeditor.hint.fontSize'); }
  .ox-property-editor-error .pi { font-size: 0.75rem; }
  .ox-property-editor-hint { margin: 0; color: dt('oxpropertyeditor.hint.color'); font-size: dt('oxpropertyeditor.hint.fontSize'); }
  .ox-property-editor-default { white-space: nowrap; }
  .ox-property-editor-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const classes = {
  root: 'ox-property-editor p-component',
  field: ({ inline, invalid }: { inline?: boolean; invalid?: boolean }) => ['ox-property-editor-field', { 'ox-property-editor-field-inline': inline, 'ox-property-editor-field-invalid': invalid }],
  label: 'ox-property-editor-label',
  required: 'ox-property-editor-required',
  control: 'ox-property-editor-control',
  input: 'ox-property-editor-input',
  number: 'ox-property-editor-number',
  select: 'ox-property-editor-select',
  checkbox: 'ox-property-editor-checkbox',
  textarea: 'ox-property-editor-textarea',
  reset: 'ox-property-editor-reset',
  readonly: 'ox-property-editor-readonly',
  error: 'ox-property-editor-error',
  hint: 'ox-property-editor-hint',
  default: 'ox-property-editor-default',
  srOnly: 'ox-property-editor-sr-only',
};

@Injectable()
export class PropertyEditorStyle extends OxStyle {
  override name = 'oxpropertyeditor';
  override tokens = propertyEditorTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PropertyEditorClasses {
  root = 'ox-property-editor',
  field = 'ox-property-editor-field',
  label = 'ox-property-editor-label',
  required = 'ox-property-editor-required',
  control = 'ox-property-editor-control',
  input = 'ox-property-editor-input',
  number = 'ox-property-editor-number',
  select = 'ox-property-editor-select',
  checkbox = 'ox-property-editor-checkbox',
  textarea = 'ox-property-editor-textarea',
  reset = 'ox-property-editor-reset',
  readonly = 'ox-property-editor-readonly',
  error = 'ox-property-editor-error',
  hint = 'ox-property-editor-hint',
  default = 'ox-property-editor-default',
  srOnly = 'ox-property-editor-sr-only',
}
