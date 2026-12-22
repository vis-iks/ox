import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, contentChildren, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { type PropertyError, type PropertyField, type PropertyValue, type PropertyValues, displayValue, validateAll, withDefaults } from './property-editor-model';
import { PropertyEditorStyle } from './property-editor-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PropertyEditorPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  field?: Record<string, unknown>;
  label?: Record<string, unknown>;
  required?: Record<string, unknown>;
  control?: Record<string, unknown>;
  input?: Record<string, unknown>;
  number?: Record<string, unknown>;
  select?: Record<string, unknown>;
  checkbox?: Record<string, unknown>;
  textarea?: Record<string, unknown>;
  reset?: Record<string, unknown>;
  readonly?: Record<string, unknown>;
  error?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  default?: Record<string, unknown>;
  srOnly?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `choose` (the placeholder of a choice),
 * `default` (`{value}`), `none`, `yes`, `no` and one message per problem, `errorRequired`,
 * `errorMin` (`{min}`), `errorMax` (`{max}`), `errorPattern` (`{rule}`), `errorMaxLength` (`{max}`)
 * and `errorOption`. The spoken ones are under `translation.aria`: `required`, `readOnly` and `reset` (`{field}`).
 */
export const PROPERTY_EDITOR_TRANSLATION_KEYS = {
  choose: 'oxPropertyEditorChoose',
  default: 'oxPropertyEditorDefault',
  none: 'oxPropertyEditorNone',
  yes: 'oxPropertyEditorYes',
  no: 'oxPropertyEditorNo',
  errorRequired: 'oxPropertyEditorErrorRequired',
  errorMin: 'oxPropertyEditorErrorMin',
  errorMax: 'oxPropertyEditorErrorMax',
  errorPattern: 'oxPropertyEditorErrorPattern',
  errorMaxLength: 'oxPropertyEditorErrorMaxLength',
  errorOption: 'oxPropertyEditorErrorOption',
  required: 'oxPropertyEditorRequired',
  readOnly: 'oxPropertyEditorReadOnly',
  reset: 'oxPropertyEditorReset',
} as const;

type TextKey = keyof typeof PROPERTY_EDITOR_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['required', 'readOnly', 'reset'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  choose: 'Choose…',
  default: 'Default: {value}',
  none: '—',
  yes: 'Yes',
  no: 'No',
  errorRequired: 'This field is required.',
  errorMin: 'Must be at least {min}.',
  errorMax: 'Must be at most {max}.',
  errorPattern: 'Must be {rule}.',
  errorMaxLength: 'At most {max} characters.',
  errorOption: 'Choose one of the options.',
  required: '(required)',
  readOnly: '(read-only)',
  reset: 'Reset {field} to its default',
};

/** What the editor reports after every change. */
export interface PropertyChange {
  readonly value: PropertyValues;
  readonly valid: boolean;
  readonly errors: Readonly<Record<string, PropertyError>>;
}

/** A field with its state, for a template that draws its control. */
export interface PropertyFieldView {
  readonly field: PropertyField;
  /** The `id` the label points at: put it on your control (`inputId`, `id`). */
  readonly id: string;
  /** The current value. */
  readonly value: PropertyValue | undefined;
  /** The problem is shown (the field was left, or `showErrors` is on). */
  readonly invalid: boolean;
  /** The `id` of the error message, for `aria-describedby`; `null` when there is none. */
  readonly describedBy: string | null;
  /** Changes the value and reports `onChange`. */
  readonly set: (value: PropertyValue | undefined) => void;
  /** Marks the field as left, so its problem shows; call it on blur. */
  readonly touch: () => void;
}
export interface PropertyFieldContext {
  readonly $implicit: PropertyFieldView;
}

/**
 * Draws the control of every field of one kind in place of the built-in one: a colour picker, a
 * tag list, a date picker. `oxPropertyField="color"` takes the fields with `type: 'color'`, and the
 * same name overrides a built-in type (`"date"`, `"number"`). The label, the required mark, the
 * reset button, the error and the help stay.
 */
@Directive({ selector: 'ng-template[oxPropertyField]' })
export class OxPropertyField {
  /** The `type` of the fields it draws. */
  readonly kind = input.required<string>({ alias: 'oxPropertyField' });
  readonly template = inject<TemplateRef<PropertyFieldContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxPropertyField, context: unknown): context is PropertyFieldContext {
    void context;
    return true;
  }
}

/** What stands in place of the fields (a skeleton while the schema loads, an error message). */
@Directive({ selector: 'ng-template[oxPropertyState]' })
export class OxPropertyState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxPropertyState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const PROPERTY_EDITOR_INSTANCE = new InjectionToken<OxPropertyEditor>('PROPERTY_EDITOR_INSTANCE');
let instances = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A form built from a list of fields: text, number (bounds, decimals, unit), yes/no, a choice, a
 * date, multi-line text and read-only rows; required marks, help, the default with a reset, and
 * validation messages after a field is left (or at once with `showErrors`). It holds no data of its
 * own: `value` in, `onChange` out with the whole value and whether it is valid, so you decide when
 * to save. A field type of your own is a slot: `oxPropertyField="kind"` draws the control of every
 * field with that `type`.
 *
 * ```html
 * <ox-property-editor [fields]="fields" [value]="value()" (onChange)="draft.set($event)" />
 * ```
 */
@Component({
  selector: 'ox-property-editor',
  imports: [Bind, NgTemplateOutlet, FormsModule, ButtonModule, Checkbox, InputNumber, InputText, Select, Textarea, Tooltip],
  template: `
    <ng-template #builtIn let-view>
      @let field = view.field;
      @switch (field.type) {
        @case ('number') {
          <p-inputnumber
            [class]="cx('number')"
            [pt]="part('number')"
            [inputId]="view.id"
            [min]="field.min ?? null"
            [max]="field.max ?? null"
            [minFractionDigits]="field.decimals ?? 0"
            [maxFractionDigits]="field.decimals ?? 0"
            [suffix]="field.suffix ? ' ' + field.suffix : undefined"
            [useGrouping]="false"
            [locale]="locale()"
            [placeholder]="field.placeholder ?? ''"
            [invalid]="view.invalid"
            [ngModel]="view.value"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="view.set($event)"
            (focusout)="view.touch()"
          />
        }
        @case ('enum') {
          <p-select
            [class]="cx('select')"
            [pt]="part('select')"
            appendTo="body"
            [autofocus]="false"
            [inputId]="view.id"
            [options]="field.options ?? []"
            optionLabel="label"
            optionValue="value"
            [placeholder]="field.placeholder ?? texts().choose"
            [showClear]="!field.required"
            [invalid]="view.invalid"
            [ngModel]="view.value"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="view.set($event)"
          />
        }
        @case ('boolean') {
          <p-checkbox
            [class]="cx('checkbox')"
            [pt]="part('checkbox')"
            [inputId]="view.id"
            [binary]="true"
            [invalid]="view.invalid"
            [ngModel]="view.value === true"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="view.set($event)"
          />
        }
        @case ('multiline') {
          <textarea
            pTextarea
            rows="3"
            class="ox-property-editor-textarea"
            [pTextareaPT]="part('textarea')"
            [fluid]="true"
            [id]="view.id"
            [placeholder]="field.placeholder ?? ''"
            [attr.aria-invalid]="view.invalid ? 'true' : null"
            [attr.aria-describedby]="view.describedBy"
            [ngModel]="view.value"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="view.set($event)"
            (focusout)="view.touch()"
          ></textarea>
        }
        @default {
          <input
            pInputText
            class="ox-property-editor-input"
            [pInputTextPT]="part('input')"
            [attr.type]="field.type === 'date' ? 'date' : 'text'"
            [id]="view.id"
            [placeholder]="field.placeholder ?? ''"
            [attr.aria-invalid]="view.invalid ? 'true' : null"
            [attr.aria-describedby]="view.describedBy"
            [ngModel]="view.value"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="view.set($event)"
            (focusout)="view.touch()"
          />
        }
      }
    </ng-template>

    <ng-template #control let-view>
      <ng-container [ngTemplateOutlet]="slotFor(view.field.type) ?? builtIn" [ngTemplateOutletContext]="{ $implicit: view }" />
    </ng-template>

    @if (ownState(); as state) {
      <ng-container [ngTemplateOutlet]="state" />
    } @else {
      @for (field of fields(); track field.key) {
        @let view = viewOf(field);
        @let inline = field.type === 'boolean' && !field.readonly;
        <div [class]="cx('field', { inline: inline, invalid: view.invalid })" [pBind]="ptm('field')">
          @if (inline) {
            <ng-container [ngTemplateOutlet]="control" [ngTemplateOutletContext]="{ $implicit: view }" />
          }
          @if (field.readonly) {
            <span [class]="cx('label')" [pBind]="ptm('label')">{{ field.label }}</span>
          } @else {
            <label [class]="cx('label')" [pBind]="ptm('label')" [for]="view.id">
              {{ field.label }}
              @if (field.required) {
                <span [class]="cx('required')" [pBind]="ptm('required')" aria-hidden="true">*</span>
                <span [class]="cx('srOnly')" [pBind]="ptm('srOnly')">{{ texts().required }}</span>
              }
            </label>
          }

          @if (field.readonly) {
            <span [class]="cx('readonly')" [pBind]="ptm('readonly')">
              <i class="pi pi-lock" aria-hidden="true"></i>
              <span>{{ display(field, values()[field.key]) }}</span>
              <span [class]="cx('srOnly')" [pBind]="ptm('srOnly')">{{ texts().readOnly }}</span>
            </span>
          } @else if (!inline) {
            <div [class]="cx('control')" [pBind]="ptm('control')">
              <ng-container [ngTemplateOutlet]="control" [ngTemplateOutletContext]="{ $implicit: view }" />
              @if (!isDefault(field)) {
                <p-button
                  type="button"
                  size="small"
                  severity="secondary"
                  [rounded]="true"
                  [text]="true"
                  icon="pi pi-undo"
                  [class]="cx('reset')"
                  [pt]="part('reset')"
                  [ariaLabel]="fill('reset', { field: field.label })"
                  [pTooltip]="fill('reset', { field: field.label })"
                  tooltipPosition="top"
                  [showDelay]="150"
                  (onClick)="reset(field)"
                />
              }
            </div>
          }

          @if (view.invalid && errorOf(field); as error) {
            <p [class]="cx('error')" [pBind]="ptm('error')" [id]="view.describedBy" role="alert"><i class="pi pi-times-circle" aria-hidden="true"></i>{{ error }}</p>
          }
          @if (field.help || (field.default !== undefined && !field.readonly)) {
            <p [class]="cx('hint')" [pBind]="ptm('hint')">
              {{ field.help }}
              @if (field.default !== undefined && !field.readonly) {
                <span [class]="cx('default')" [pBind]="ptm('default')">{{ fill('default', { value: display(field, field.default) }) }}</span>
              }
            </p>
          }
        </div>
      }
    }
  `,
  providers: [PropertyEditorStyle, { provide: PROPERTY_EDITOR_INSTANCE, useExisting: OxPropertyEditor }, { provide: PARENT_INSTANCE, useExisting: OxPropertyEditor }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxPropertyEditor extends BaseComponent<PropertyEditorPassThrough> {
  componentName = 'OxPropertyEditor';
  $pcOxPropertyEditor: OxPropertyEditor | undefined = inject(PROPERTY_EDITOR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PropertyEditorStyle);

  /** The fields, in the order they are shown. */
  readonly fields = input<readonly PropertyField[]>([]);
  /** The values by field key; a missing one takes the field's default. */
  readonly value = input<PropertyValues>({});
  /** Shows every problem now, not only for fields already left (after a failed save). */
  readonly showErrors = input(false, { transform: booleanAttribute });
  /** The locale of numbers and dates. */
  readonly locale = input('en-GB');
  /** How a value reads in a read-only row and in the "default" hint; return `null` to use the built-in words (`displayValue`). */
  readonly formatValue = input<((field: PropertyField, value: PropertyValue | undefined) => string | null) | null>(null);

  /** The value changed: the whole value, whether it is valid, and each problem by field key. */
  readonly onChange = output<PropertyChange>();

  /** The `oxPropertyField` templates, by `type`, as an input for a wrapper that passes its own on. */
  readonly fieldTemplates = input<Readonly<Record<string, TemplateRef<PropertyFieldContext>>> | null>(null);
  /** What replaces the fields, for a wrapper; the same as projecting `oxPropertyState`. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);

  private readonly fieldSlots = contentChildren(OxPropertyField);
  private readonly stateSlot = contentChild(OxPropertyState);
  private readonly bySlot = computed(() => {
    const map = new Map<string, TemplateRef<PropertyFieldContext>>();
    for (const slot of this.fieldSlots()) map.set(slot.kind(), slot.template);
    for (const [kind, template] of Object.entries(this.fieldTemplates() ?? {})) map.set(kind, template);
    return map;
  });
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly instance = ++instances;
  protected readonly values = linkedSignal(() => withDefaults(this.fields(), this.value()));
  protected readonly errors = computed(() => validateAll(this.fields(), this.values()));
  private readonly touched = signal<ReadonlySet<string>>(new Set());

  protected slotFor(type: string): TemplateRef<PropertyFieldContext> | null {
    return this.bySlot().get(type) ?? null;
  }

  protected fieldId(field: PropertyField): string {
    return `ox-property-editor-${this.instance}-${field.key}`;
  }

  /** A field's view: its value and state, and the functions a slot calls. */
  protected viewOf(field: PropertyField): PropertyFieldView {
    const shown = this.errorOf(field) !== null;
    const id = this.fieldId(field);
    return {
      field,
      id,
      value: this.values()[field.key],
      invalid: shown,
      describedBy: shown ? `${id}-error` : null,
      set: (value) => this.set(field, value),
      touch: () => this.touch(field),
    };
  }

  protected errorOf(field: PropertyField): string | null {
    const error = this.errors()[field.key];
    if (!error || !(this.showErrors() || this.touched().has(field.key))) return null;
    if (error.code === 'custom') return error.message ?? '';
    const key = `error${error.code.charAt(0).toUpperCase()}${error.code.slice(1)}` as TextKey;
    return fill(this.texts()[key], error.params);
  }

  protected display(field: PropertyField, value: PropertyValue | undefined): string {
    const own = this.formatValue()?.(field, value);
    if (own !== null && own !== undefined) return own;
    const texts = this.texts();
    return displayValue(field, value, texts, this.locale());
  }

  protected isDefault(field: PropertyField): boolean {
    return field.default === undefined || this.values()[field.key] === field.default;
  }

  protected set(field: PropertyField, value: PropertyValue | undefined): void {
    this.values.update((values) => ({ ...values, [field.key]: value ?? null }));
    if (field.type === 'boolean' || field.type === 'enum' || field.type === 'date') this.touch(field);
    this.emit();
  }

  protected reset(field: PropertyField): void {
    this.set(field, field.default ?? null);
  }

  protected touch(field: PropertyField): void {
    if (!this.touched().has(field.key)) this.touched.update((keys) => new Set(keys).add(field.key));
  }

  protected fill(key: TextKey, params: Readonly<Record<string, string | number>>): string {
    return fill(this.texts()[key], params);
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof PropertyEditorPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private emit(): void {
    const errors = this.errors();
    this.onChange.emit({ value: this.values(), valid: Object.keys(errors).length === 0, errors });
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[PROPERTY_EDITOR_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
