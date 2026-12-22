/** One thing a trigger can complete: `value` is what is inserted after the trigger, `label` what it is called. */
export interface OxMentionOption {
  readonly value: string;
  readonly label: string;
  /** A second, muted line or word next to the label (`@anouk`). */
  readonly description?: string;
}

/** A character that starts a completion (`@`, `#`) and what it can complete. */
export interface OxMentionTrigger {
  /** One character. */
  readonly char: string;
  readonly options: readonly OxMentionOption[];
}

/** The `@word` the caret is in. */
export interface OxMentionQuery {
  readonly trigger: string;
  /** What was typed after the trigger, lower case. */
  readonly text: string;
  /** Where the trigger character is. */
  readonly start: number;
}

/** The longest word a completion follows, and what it is made of. */
const WORD = String.raw`[\p{L}\p{N}._]{0,30}`;

/**
 * What is being typed at `caret`: a trigger character at the start of the text or after a space or `(`,
 * and the word after it, or `null`.
 */
export function mentionQueryAt(text: string, caret: number, triggers: readonly string[]): OxMentionQuery | null {
  if (triggers.length === 0) return null;
  const chars = triggers.map((char) => char.replace(/[\\\]^-]/g, String.raw`\$&`)).join('');
  const match = new RegExp(String.raw`(^|[\s(])([${chars}])(${WORD})$`, 'u').exec(text.slice(0, caret));
  if (!match) return null;
  return { trigger: match[2], text: match[3].toLowerCase(), start: caret - match[3].length - 1 };
}

/** Up to `limit` options for a query: those whose value starts with it first, then those that contain it in the value or label. */
export function mentionSuggestions(query: OxMentionQuery, options: readonly OxMentionOption[], limit = 6): OxMentionOption[] {
  const q = query.text;
  const value = (option: OxMentionOption) => option.value.toLowerCase();
  const starts = options.filter((option) => value(option).startsWith(q));
  const contains = options.filter((option) => !value(option).startsWith(q) && (value(option).includes(q) || option.label.toLowerCase().includes(q)));
  return [...starts, ...contains].slice(0, limit);
}
