/** The size maths of a splitter, pure (sizes are percentages of the splitter). */

/** `sizes` with pane `index` folded to 0 and its size given to `receiver`; `received` is what moved. */
export function foldPane(sizes: readonly number[], index: number, receiver: number): { sizes: number[]; received: number } {
  const next = [...sizes];
  const received = next[index] ?? 0;
  if (index === receiver || next[receiver] === undefined) return { sizes: next, received: 0 };
  next[receiver] += received;
  next[index] = 0;
  return { sizes: next, received };
}

/** `sizes` with pane `index` brought back to `wanted` (at most what `giver` has), taken from `giver`. */
export function unfoldPane(sizes: readonly number[], index: number, giver: number, wanted: number): number[] {
  const next = [...sizes];
  if (index === giver || next[giver] === undefined) return next;
  const taken = Math.max(0, Math.min(wanted, next[giver] - 0));
  next[giver] -= taken;
  next[index] = taken;
  return next;
}

/** Whether `size` is within the maximum of pane `index` (no maximum, a `0` or a missing one never limits). */
export function withinMax(maxSizes: readonly number[], index: number, size: number): boolean {
  const max = maxSizes[index];
  return !max || size <= max + 1e-6;
}

/** The pane next to which a fold goes: the nearest one that is not folded, away from the end; `-1` when none. */
export function foldReceiver(count: number, index: number, folded: ReadonlySet<number>): number {
  const order = index === 0 ? [1, 2] : [index - 1, index + 1];
  const candidates = [...order, ...Array.from({ length: count }, (_, i) => i)];
  return candidates.find((i) => i !== index && i >= 0 && i < count && !folded.has(i)) ?? -1;
}

/** Which pane the gutter after pane `gutter` folds: the one in front if it can fold (or is folded), else the one behind it. */
export function gutterPane(gutter: number, count: number, collapsible: ReadonlySet<number>, folded: ReadonlySet<number>): number {
  const pair = [gutter, gutter + 1].filter((i) => i >= 0 && i < count);
  return pair.find((i) => folded.has(i)) ?? pair.find((i) => collapsible.has(i)) ?? -1;
}
