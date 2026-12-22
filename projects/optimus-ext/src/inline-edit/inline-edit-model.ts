/** What typing a number came to: a number, `null` for an empty field, or `undefined` when it does not parse. */
export type InlineNumber = number | null | undefined;

/**
 * Reads the text of a number field. A comma counts as the decimal point; an empty field is `null`
 * (a cleared value); text that is not a finite number is `undefined`.
 */
export function parseInlineNumber(text: string): InlineNumber {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Whether `next` is a new value: an empty text over nothing (`null`, `undefined`) is not. */
export function isInlineChange(next: string | number | null, previous: unknown): boolean {
  if (next === previous) return false;
  return !(next === '' && (previous === null || previous === undefined));
}

/** A value as the text of its field: nothing for `null` and `undefined`. */
export function inlineText(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}
