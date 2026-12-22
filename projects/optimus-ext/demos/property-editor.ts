import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxPropertyEditor, OxPropertyField, type PropertyChange, type PropertyField, type PropertyValues } from 'optimus-ext/property-editor';

const FIELDS: readonly PropertyField[] = [
  { key: 'id', label: 'Id', type: 'string', readonly: true },
  { key: 'name', label: 'Name', type: 'string', required: true, pattern: '[a-z][a-z0-9-]*', patternMessage: 'lower-case letters, digits and dashes', maxLength: 40, help: 'Used in the address of the service.' },
  { key: 'tier', label: 'Tier', type: 'enum', required: true, options: [{ value: 'critical', label: 'Critical' }, { value: 'standard', label: 'Standard' }] },
  { key: 'replicas', label: 'Replicas', type: 'number', min: 1, max: 12, default: 3 },
  { key: 'timeout', label: 'Timeout', type: 'number', min: 0, decimals: 1, suffix: 's', default: 2.5 },
  { key: 'paging', label: 'Page on-call', type: 'boolean', default: true },
  { key: 'freeze', label: 'Freeze until', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'multiline', maxLength: 280 },
];
const VALUE: PropertyValues = { id: 'svc-checkout', name: 'checkout-api', tier: 'critical', replicas: 3, paging: true };

/**
 * Basic
 * The fields list decides the controls: text, number with bounds, decimals and a unit, yes/no, a choice, a date and multi-line text, plus a read-only row. Required marks, help, the default with a reset button, and a problem shows after a field is left. `onChange` reports the whole value and whether it is valid.
 */
@Component({
  selector: 'ox-demo-property-editor-basic',
  imports: [OxPropertyEditor, ButtonModule],
  template: `
    <ox-property-editor [fields]="fields" [value]="saved()" (onChange)="draft.set($event)" />
    <p-button label="Save" size="small" [disabled]="!draft().valid" (onClick)="saved.set(draft().value)" />
  `,
})
export class PropertyEditorBasicDemo {
  readonly fields = FIELDS;
  readonly saved = signal<PropertyValues>(VALUE);
  readonly draft = signal<PropertyChange>({ value: VALUE, valid: true, errors: {} });
}

/**
 * Errors
 * `showErrors` marks every invalid field at once, for a form that was submitted. A rule of your own is `validate` on the field.
 */
@Component({
  selector: 'ox-demo-property-editor-errors',
  imports: [OxPropertyEditor],
  template: `<ox-property-editor [fields]="fields" [value]="value" [showErrors]="true" />`,
})
export class PropertyEditorErrorsDemo {
  readonly fields: readonly PropertyField[] = [...FIELDS, { key: 'owner', label: 'Owner', type: 'string', validate: (value) => (value === 'nobody' ? 'Pick a real owner.' : null) }];
  readonly value: PropertyValues = { id: 'svc-checkout', name: 'Checkout API', tier: 'critical', replicas: 40, paging: true, owner: 'nobody' };
}

/**
 * State
 * `stateTemplate` (or `oxPropertyState`) stands in place of the fields while the schema loads or fails.
 */
@Component({
  selector: 'ox-demo-property-editor-state',
  imports: [OxPropertyEditor, ButtonModule],
  template: `
    <ng-template #loading><p role="status">Loading the fields…</p></ng-template>
    <ox-property-editor [fields]="fields" [value]="value" [stateTemplate]="waiting() ? loading : null" />
    <p-button [label]="waiting() ? 'Show the form' : 'Load again'" size="small" severity="secondary" (onClick)="waiting.set(!waiting())" />
  `,
})
export class PropertyEditorStateDemo {
  readonly fields = FIELDS.slice(0, 4);
  readonly value = VALUE;
  readonly waiting = signal(true);
}

/**
 * Template
 * A field type of your own is a slot: `oxPropertyField="color"` draws the control of every field with `type: 'color'`, and the same name replaces a built-in type. The label, required mark, reset button, error and help stay.
 */
@Component({
  selector: 'ox-demo-property-editor-template',
  imports: [OxPropertyEditor, OxPropertyField, InputText],
  template: `
    <ox-property-editor [fields]="fields" [value]="value">
      <ng-template oxPropertyField="color" let-view>
        <span style="display: flex; align-items: center; gap: 0.5rem">
          <input type="color" [id]="view.id" [value]="view.value ?? '#000000'" (input)="view.set($any($event.target).value)" (blur)="view.touch()" />
          <input pInputText size="8" [value]="view.value ?? ''" [attr.aria-label]="view.field.label" (input)="view.set($any($event.target).value)" />
        </span>
      </ng-template>
    </ox-property-editor>
  `,
})
export class PropertyEditorTemplateDemo {
  readonly fields: readonly PropertyField[] = [
    { key: 'name', label: 'Name', type: 'string', required: true },
    { key: 'accent', label: 'Accent colour', type: 'color', default: '#3b82f6', help: 'Used for the service badge.', validate: (value) => (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? null : 'Use a colour like #3b82f6.') },
  ];
  readonly value: PropertyValues = { name: 'checkout-api', accent: '#ef4444' };
}
