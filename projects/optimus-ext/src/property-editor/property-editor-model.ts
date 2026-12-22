/**
 * The schema of an `ox-property-editor` and its validation, kept pure so it can be tested and reused
 * by a page that checks a value before saving. Labels and help are already translated (or data).
 */

/** The field types the editor draws itself; any other `type` is a kind you draw in a slot (`oxPropertyField`). */
export type PropertyType = 'string' | 'number' | 'boolean' | 'enum' | 'date' | 'multiline';

export interface PropertyOption {
  readonly value: string;
  readonly label: string;
}

export interface PropertyField {
  readonly key: string;
  readonly label: string;
  /** A built-in type, or a kind of your own that an `oxPropertyField="kind"` template draws. */
  readonly type: PropertyType | (string & {});
  readonly required?: boolean;
  /** Shown as text, never edited. */
  readonly readonly?: boolean;
  /** The value a reset goes back to; shown next to the help. */
  readonly default?: PropertyValue;
  readonly help?: string;
  readonly placeholder?: string;
  /** For `enum`. */
  readonly options?: readonly PropertyOption[];
  /** For `number`. */
  readonly min?: number;
  readonly max?: number;
  readonly decimals?: number;
  readonly suffix?: string;
  /** For `string`: a regular expression the whole value must match, with the text of its rule. */
  readonly pattern?: string;
  readonly patternMessage?: string;
  /** For `string` and `multiline`. */
  readonly maxLength?: number;
  /** A rule of your own, for any type: the problem in words (already translated), or `null` when the value is fine. Runs after the built-in rules. */
  readonly validate?: (value: PropertyValue | undefined) => string | null;
}

export type PropertyValue = string | number | boolean | null;
export type PropertyValues = Readonly<Record<string, PropertyValue>>;

/** What is wrong with a field, as a code the component translates; `custom` carries the `message` of a `validate` rule. */
export interface PropertyError {
  readonly code: 'required' | 'min' | 'max' | 'pattern' | 'maxLength' | 'option' | 'custom';
  readonly params: Readonly<Record<string, string | number>>;
  /** The words of a `custom` problem. */
  readonly message?: string;
}

/** Whether a value counts as empty: `null`, `undefined` or text that is blank. */
export function isEmpty(value: PropertyValue | undefined): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}

/** The first problem with `value` for `field`, or `null`. Read-only fields are never invalid. */
export function validateField(field: PropertyField, value: PropertyValue | undefined): PropertyError | null {
  if (field.readonly) return null;
  if (isEmpty(value)) return field.required && field.type !== 'boolean' ? { code: 'required', params: {} } : null;
  if (field.type === 'number' && typeof value === 'number') {
    if (field.min !== undefined && value < field.min) return { code: 'min', params: { min: field.min } };
    if (field.max !== undefined && value > field.max) return { code: 'max', params: { max: field.max } };
  }
  if ((field.type === 'string' || field.type === 'multiline') && typeof value === 'string') {
    if (field.maxLength !== undefined && value.length > field.maxLength) return { code: 'maxLength', params: { max: field.maxLength } };
    if (field.pattern && !new RegExp(`^(?:${field.pattern})$`).test(value)) return { code: 'pattern', params: { rule: field.patternMessage ?? field.pattern } };
  }
  if (field.type === 'enum' && !(field.options ?? []).some((option) => option.value === value)) return { code: 'option', params: {} };
  const custom = field.validate?.(value);
  return custom ? { code: 'custom', params: {}, message: custom } : null;
}

/** Every field's problem, by key; empty when the value is valid. */
export function validateAll(fields: readonly PropertyField[], values: PropertyValues): Readonly<Record<string, PropertyError>> {
  const errors: Record<string, PropertyError> = {};
  for (const field of fields) {
    const error = validateField(field, values[field.key]);
    if (error) errors[field.key] = error;
  }
  return errors;
}

/** `values` with every missing field set to its default (or `null`). */
export function withDefaults(fields: readonly PropertyField[], values: PropertyValues): PropertyValues {
  const filled: Record<string, PropertyValue> = { ...values };
  for (const field of fields) {
    if (!(field.key in filled)) filled[field.key] = field.default ?? (field.type === 'boolean' ? false : null);
  }
  return filled;
}

/** The words for a value in a read-only row or a "default" hint: `none`, `yes`, `no` for the empty, true and false, the label of an enum option, a number with its suffix, a date in `locale`. */
export function displayValue(field: PropertyField, value: PropertyValue | undefined, words: { readonly none: string; readonly yes: string; readonly no: string }, locale: string): string {
  if (value === null || value === undefined || value === '') return words.none;
  if (field.type === 'boolean') return value ? words.yes : words.no;
  if (field.type === 'enum') return field.options?.find((option) => option.value === value)?.label ?? String(value);
  if (field.type === 'date' && typeof value === 'string') {
    const at = new Date(`${value.slice(0, 10)}T12:00:00Z`);
    return Number.isNaN(at.getTime()) ? value : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(at);
  }
  if (field.type === 'number' && typeof value === 'number') return `${value}${field.suffix ? ` ${field.suffix}` : ''}`;
  return String(value);
}
