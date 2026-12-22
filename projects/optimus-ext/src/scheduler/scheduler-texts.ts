/** Fills the `{name}` placeholders of a text; one without a value stays as written. */
export function fillText(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Reads a component's texts from Optimus's translation: `keys` maps each text to its key, a text in
 * `spoken` is read from `translation.aria`, the rest from the top level. A key the app does not
 * translate keeps its English default.
 */
export function readSchedulerTexts<K extends string>(translation: unknown, keys: Readonly<Record<K, string>>, defaults: Readonly<Record<K, string>>, spoken: readonly NoInfer<K>[] = []): Readonly<Record<K, string>> {
  const top = (translation ?? {}) as Readonly<Record<string, unknown>>;
  const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
  const read = (name: K): string => {
    const value = (spoken.includes(name) ? aria : top)[keys[name]];
    return typeof value === 'string' ? value : defaults[name];
  };
  return Object.fromEntries((Object.keys(defaults) as K[]).map((name) => [name, read(name)])) as Record<K, string>;
}
