/** A level: a value (a price, a rate, a bid amount) and the size resting there. */
export interface DepthLevel {
  readonly value: number;
  readonly size: number;
}

export type DepthSide = 'upper' | 'lower';

export interface DepthLadderRow extends DepthLevel {
  readonly side: DepthSide;
  /** Size from the level nearest the spread out to this one. */
  readonly total: number;
  /** `total` as a share (0-1) of the deeper side's total over the shown levels: the depth bar. */
  readonly depth: number;
}

export interface DepthLadder {
  /** Highest value first, so the nearest level sits just above the spread. */
  readonly upper: readonly DepthLadderRow[];
  /** Highest value first: the nearest level sits just below the spread. */
  readonly lower: readonly DepthLadderRow[];
  /** The lowest value of the upper side. */
  readonly nearestUpper: number | null;
  /** The highest value of the lower side. */
  readonly nearestLower: number | null;
  /** `nearestUpper - nearestLower`; null while a side is empty. */
  readonly spread: number | null;
  readonly mid: number | null;
  /** The spread relative to the mid value. */
  readonly spreadRatio: number | null;
}

/**
 * The ladder: the nearest `levels` on each side (levels without size are dropped), cumulative
 * totals from the spread outwards, and depth bars scaled to the deeper side so both compare.
 */
export function buildDepthLadder(upper: readonly DepthLevel[], lower: readonly DepthLevel[], levels = 8): DepthLadder {
  const topLower = [...lower].filter((l) => l.size > 0).sort((a, b) => b.value - a.value).slice(0, levels);
  const topUpper = [...upper].filter((l) => l.size > 0).sort((a, b) => a.value - b.value).slice(0, levels);
  const cumulative = (side: readonly DepthLevel[]): number[] => {
    let total = 0;
    return side.map((l) => (total += l.size));
  };
  const lowerTotals = cumulative(topLower);
  const upperTotals = cumulative(topUpper);
  const deepest = Math.max(1, lowerTotals[lowerTotals.length - 1] ?? 0, upperTotals[upperTotals.length - 1] ?? 0);
  const rows = (side: readonly DepthLevel[], totals: readonly number[], kind: DepthSide): DepthLadderRow[] =>
    side.map((l, i) => ({ ...l, side: kind, total: totals[i], depth: totals[i] / deepest }));

  const nearestLower = topLower[0]?.value ?? null;
  const nearestUpper = topUpper[0]?.value ?? null;
  const both = nearestLower !== null && nearestUpper !== null;
  const spread = both ? nearestUpper - nearestLower : null;
  const mid = both ? (nearestLower + nearestUpper) / 2 : null;
  return {
    upper: rows(topUpper, upperTotals, 'upper').reverse(),
    lower: rows(topLower, lowerTotals, 'lower'),
    nearestUpper,
    nearestLower,
    spread,
    mid,
    spreadRatio: spread !== null && mid ? spread / mid : null,
  };
}
