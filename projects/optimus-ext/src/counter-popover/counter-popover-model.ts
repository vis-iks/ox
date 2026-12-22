/** One counter: a name, its limits. `max` may depend on the other counters (the caller builds the list from its values). */
export interface CounterItem {
  readonly key: string;
  /** What it counts, already translated (`Adults`). */
  readonly label: string;
  readonly min?: number;
  readonly max?: number;
}

export type CounterValues = Readonly<Record<string, number>>;

/** Keeps a dependency between counters (`rooms ≤ adults`): gets the values after a step and the key that moved. */
export type CounterRule = (values: CounterValues, changed: string) => CounterValues;

/** The value of `item` in `values`, within its limits. */
export function clampCounter(item: CounterItem, value: number): number {
  return Math.max(item.min ?? 0, Math.min(item.max ?? Number.POSITIVE_INFINITY, value));
}

/**
 * `values` after moving counter `key` by `by`, within its limits and then through `rule`; the same
 * object when nothing changes.
 */
export function stepCounter(items: readonly CounterItem[], values: CounterValues, key: string, by: number, rule?: CounterRule | null): CounterValues {
  const item = items.find((candidate) => candidate.key === key);
  if (!item) return values;
  const next: CounterValues = { ...values, [key]: clampCounter(item, (values[key] ?? item.min ?? 0) + by) };
  const ruled = rule ? rule(next, key) : next;
  const same = Object.keys(ruled).length === Object.keys(values).length && Object.keys(ruled).every((k) => ruled[k] === values[k]);
  return same ? values : ruled;
}
