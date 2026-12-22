/**
 * The item a key moves to, or `null` for another key: Left and Right one item, Home and End the
 * ends. Never outside the list.
 */
export function filmstripTarget(key: string, index: number, count: number): number | null {
  if (count <= 0) return null;
  const targets: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 };
  return key in targets ? Math.min(Math.max(targets[key], 0), count - 1) : null;
}

/**
 * Where the strip must scroll so the frame `[left, left + width]` is whole in view, or `null` when
 * it already is. `scrollLeft` and `viewWidth` are the strip's.
 */
export function filmstripScrollTarget(left: number, width: number, scrollLeft: number, viewWidth: number): number | null {
  if (left < scrollLeft) return left;
  if (left + width > scrollLeft + viewWidth) return left + width - viewWidth;
  return null;
}
