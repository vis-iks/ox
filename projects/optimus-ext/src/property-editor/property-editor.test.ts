import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPropertyEditor, OxPropertyField, OxPropertyState, type PropertyChange } from './property-editor';
import { type PropertyField, type PropertyValues, displayValue, validateAll, validateField, withDefaults } from './property-editor-model';

const FIELDS: readonly PropertyField[] = [
  { key: 'name', label: 'Name', type: 'string', required: true, pattern: '[a-z][a-z0-9-]*', patternMessage: 'lower-case, digits and dashes', maxLength: 20 },
  { key: 'replicas', label: 'Replicas', type: 'number', min: 1, max: 12, default: 3 },
  { key: 'tier', label: 'Tier', type: 'enum', required: true, options: [{ value: 'critical', label: 'Critical' }] },
  { key: 'paging', label: 'Paging', type: 'boolean' },
  { key: 'id', label: 'Id', type: 'string', readonly: true, required: true },
];

describe('validateField', () => {
  it('requires a value, counting blank text as empty', () => {
    expect(validateField(FIELDS[0], '  ')?.code).toBe('required');
    expect(validateField(FIELDS[1], null)).toBeNull();
  });

  it('checks number bounds', () => {
    expect(validateField(FIELDS[1], 0)).toEqual({ code: 'min', params: { min: 1 } });
    expect(validateField(FIELDS[1], 13)).toEqual({ code: 'max', params: { max: 12 } });
    expect(validateField(FIELDS[1], 4)).toBeNull();
  });

  it('checks the whole text against the pattern and the length', () => {
    expect(validateField(FIELDS[0], 'Checkout')).toEqual({ code: 'pattern', params: { rule: 'lower-case, digits and dashes' } });
    expect(validateField(FIELDS[0], 'checkout-api')).toBeNull();
    expect(validateField(FIELDS[0], 'a'.repeat(21))?.code).toBe('maxLength');
  });

  it('accepts only listed options and never fails a read-only field', () => {
    expect(validateField(FIELDS[2], 'other')?.code).toBe('option');
    expect(validateField(FIELDS[4], null)).toBeNull();
  });
});

describe('validateAll and withDefaults', () => {
  it('fills defaults and reports every invalid field', () => {
    const values = withDefaults(FIELDS, { name: 'X' });
    expect(values).toMatchObject({ replicas: 3, paging: false, tier: null });
    expect(Object.keys(validateAll(FIELDS, values))).toEqual(['name', 'tier']);
  });
});

describe('custom rules and display', () => {
  it('runs a rule of your own after the built-in ones', () => {
    const field: PropertyField = { key: 'colour', label: 'Colour', type: 'color', validate: (value) => (value === '#000' ? 'Not black' : null) };
    expect(validateField(field, '#000')).toEqual({ code: 'custom', params: {}, message: 'Not black' });
    expect(validateField(field, '#fff')).toBeNull();
  });

  it('writes values for a read-only row', () => {
    const words = { none: '-', yes: 'Y', no: 'N' };
    expect(displayValue(FIELDS[1], null, words, 'en')).toBe('-');
    expect(displayValue(FIELDS[3], true, words, 'en')).toBe('Y');
    expect(displayValue(FIELDS[2], 'critical', words, 'en')).toBe('Critical');
    expect(displayValue({ key: 'd', label: 'D', type: 'date' }, '2026-03-05', words, 'en-GB')).toBe('5 Mar 2026');
    expect(displayValue({ key: 'n', label: 'N', type: 'number', suffix: 'ms' }, 5, words, 'en')).toBe('5 ms');
  });
});

const EDITOR_FIELDS: readonly PropertyField[] = [
  { key: 'id', label: 'Id', type: 'string', readonly: true },
  { key: 'name', label: 'Name', type: 'string', required: true, pattern: '[a-z]+', patternMessage: 'lower-case letters', help: 'Shown everywhere' },
  { key: 'replicas', label: 'Replicas', type: 'number', min: 1, max: 12, default: 3 },
  { key: 'paging', label: 'Paging', type: 'boolean' },
  { key: 'tier', label: 'Tier', type: 'enum', options: [{ value: 'critical', label: 'Critical' }, { value: 'standard', label: 'Standard' }] },
  { key: 'notes', label: 'Notes', type: 'multiline' },
  { key: 'colour', label: 'Colour', type: 'color' },
];

@Component({
  imports: [OxPropertyEditor, OxPropertyField],
  template: `
    <ox-property-editor [fields]="fields" [value]="value" [showErrors]="true" (onChange)="changes.push($event)">
      <ng-template oxPropertyField="color" let-view>
        <button type="button" class="swatch" [id]="view.id" [attr.aria-describedby]="view.describedBy" (click)="view.set('#f00'); view.touch()" [textContent]="view.value ?? 'pick'"></button>
      </ng-template>
      <ng-template oxPropertyField="boolean" let-view>
        <input type="checkbox" class="own-check" [id]="view.id" [checked]="view.value === true" (change)="view.set(!view.value)" />
      </ng-template>
    </ox-property-editor>
  `,
})
class WithSlots {
  readonly fields = EDITOR_FIELDS;
  readonly value: PropertyValues = { id: 'svc-1', name: 'Bad Name', colour: '#000' };
  readonly changes: PropertyChange[] = [];
}

@Component({
  imports: [OxPropertyEditor, OxPropertyState],
  template: `<ox-property-editor [fields]="fields"><ng-template oxPropertyState><span class="skeleton" [textContent]="'Loading'"></span></ng-template></ox-property-editor>`,
})
class StateHost {
  readonly fields = EDITOR_FIELDS;
}

describe('OxPropertyEditor', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxPropertyEditor);
    for (const [name, value] of Object.entries({ fields: EDITOR_FIELDS.slice(0, 6), value: { id: 'svc-1', name: 'ok', replicas: 5 }, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture;
  }

  it('draws a labelled control per field, a read-only row, help, and a default hint', () => {
    const fixture = render({ pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    const fields = host.querySelectorAll('.ox-property-editor-field');
    expect(fields.length).toBe(6);
    expect(fields[0].querySelector('.ox-property-editor-readonly')?.textContent).toContain('svc-1');
    expect(fields[0].querySelector('label')).toBeNull();
    const label = fields[1].querySelector('label')!;
    expect(label.textContent).toContain('Name');
    expect(label.textContent).toContain('(required)');
    expect(host.querySelector<HTMLInputElement>(`#${label.htmlFor}`)).not.toBeNull();
    expect(fields[1].querySelector('.ox-property-editor-hint')?.textContent).toContain('Shown everywhere');
    expect(fields[2].querySelector('.ox-property-editor-hint')?.textContent).toContain('Default: 3');
    expect(host.querySelector('.ox-property-editor-field-inline')?.querySelector('p-checkbox')).not.toBeNull();
    expect(host.querySelector('.ox-property-editor-field-inline > label')?.textContent?.trim()).toBe('Paging');
    fixture.destroy();
  });

  it('reports the whole value with its validity, and shows a problem only after the field is left', () => {
    const fixture = render({ value: { name: '' } });
    const host = fixture.nativeElement as HTMLElement;
    const changes: PropertyChange[] = [];
    fixture.componentInstance.onChange.subscribe((change) => changes.push(change));
    const input = host.querySelector<HTMLInputElement>('input.ox-property-editor-input')!;
    expect(host.querySelector('[role="alert"]')).toBeNull();
    input.value = 'Bad';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(changes.at(-1)).toMatchObject({ valid: false, value: { name: 'Bad' }, errors: { name: { code: 'pattern' } } });
    expect(host.querySelector('[role="alert"]')).toBeNull();
    input.dispatchEvent(new Event('focusout', { bubbles: true }));
    fixture.detectChanges();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Must be lower-case letters.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(host.querySelector('[role="alert"]')?.id);
    input.value = 'good';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(changes.at(-1)?.valid).toBe(true);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    fixture.destroy();
  });

  it('shows every problem at once with showErrors, and a reset goes back to the default', () => {
    const fixture = render({ value: { name: '', replicas: 7 }, showErrors: true });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('This field is required.');
    const changes: PropertyChange[] = [];
    fixture.componentInstance.onChange.subscribe((change) => changes.push(change));
    const reset = host.querySelector<HTMLButtonElement>('.ox-property-editor-reset button')!;
    expect(reset.getAttribute('aria-label')).toBe('Reset Replicas to its default');
    reset.click();
    fixture.detectChanges();
    expect(changes.at(-1)?.value['replicas']).toBe(3);
    expect(host.querySelector('.ox-property-editor-reset')).toBeNull();
    fixture.destroy();
  });

  it('reads its words from the Optimus translation', () => {
    const fixture = TestBed.createComponent(OxPropertyEditor);
    TestBed.inject(Optimus).setTranslation({ oxPropertyEditorErrorRequired: 'Verplicht.', aria: { oxPropertyEditorRequired: '(verplicht)' } } as never);
    fixture.componentRef.setInput('fields', [EDITOR_FIELDS[1]]);
    fixture.componentRef.setInput('showErrors', true);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Verplicht.');
    expect(host.querySelector('label')?.textContent).toContain('(verplicht)');
    fixture.destroy();
  });

  it('draws a field kind of your own in a slot and keeps the label, error and help', () => {
    const fixture = TestBed.createComponent(WithSlots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const colour = [...host.querySelectorAll('.ox-property-editor-field')].find((field) => field.textContent?.includes('Colour'))!;
    const swatch = colour.querySelector<HTMLButtonElement>('button.swatch')!;
    expect(swatch.textContent).toBe('#000');
    expect(colour.querySelector('label')?.htmlFor).toBe(swatch.id);
    swatch.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.changes.at(-1)?.value['colour']).toBe('#f00');
    expect(swatch.textContent).toBe('#f00');
    // other fields still use the built-in controls, and an error shows for them
    expect(host.querySelectorAll('input[type="text"]').length).toBeGreaterThan(0);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Must be lower-case letters.');
    fixture.destroy();
  });

  it('lets a slot replace a built-in type, and keeps the inline layout and label order for a yes/no', () => {
    const fixture = TestBed.createComponent(WithSlots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const paging = host.querySelector('.ox-property-editor-field-inline')!;
    expect(paging.querySelector('input.own-check')).not.toBeNull();
    expect(paging.querySelector('p-checkbox')).toBeNull();
    const children = [...paging.children].map((child) => child.tagName.toLowerCase());
    expect(children.indexOf('input')).toBeLessThan(children.indexOf('label'));
    paging.querySelector<HTMLInputElement>('input.own-check')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.changes.at(-1)?.value['paging']).toBe(true);
    fixture.destroy();
  });

  it('replaces the fields with a state', () => {
    const fixture = TestBed.createComponent(StateHost);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.skeleton')?.textContent).toBe('Loading');
    expect(host.querySelector('.ox-property-editor-field')).toBeNull();
    fixture.destroy();
  });
});
