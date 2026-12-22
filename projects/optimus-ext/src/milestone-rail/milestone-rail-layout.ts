const DAY = 24 * 60 * 60 * 1000;

interface Window {
  readonly from: number;
  readonly to: number;
}

/** The window around all of `times`, padded by `padding` (a fraction of the span) each side. */
function extentWindow(times: readonly number[], padding: number, minSpan: number): Window {
  const min = Math.min(...times);
  const max = Math.max(...times);
  const span = Math.max(minSpan, max - min);
  const centre = (min + max) / 2;
  const padded = span * (1 + 2 * padding);
  return { from: centre - padded / 2, to: centre + padded / 2 };
}

function fraction(t: number, window: Window): number {
  return (t - window.from) / (window.to - window.from);
}

/** Milestone layout as pure functions: lanes per group, positions along one shared date axis. */

export interface MilestoneLike {
  readonly id: string;
  readonly date: number;
  readonly group?: string | null;
  readonly state: string;
}

export interface PlacedMilestone<T extends MilestoneLike> {
  readonly item: T;
  /** 0–1 along the axis. */
  readonly at: number;
  /** Labels alternate above and below the rail so neighbours do not overlap. */
  readonly side: 'above' | 'below';
}

export interface MilestoneLane<T extends MilestoneLike> {
  readonly group: string | null;
  readonly items: readonly PlacedMilestone<T>[];
  readonly done: number;
}

/** Groups the items into one lane per group (ungrouped ones share a lane), sorted by date, with each position as a 0 to 1 share of the shared date axis, alternating above and below, and where today falls. */
export function milestoneLanes<T extends MilestoneLike>(items: readonly T[], today: number): { lanes: MilestoneLane<T>[]; today: number } {
  const window = extentWindow([...items.map((item) => item.date), today], 0.06, 7 * DAY);
  const groups = new Map<string | null, T[]>();
  for (const item of items) {
    const key = item.group ?? null;
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }
  const lanes = [...groups].map(([group, list]) => {
    const sorted = [...list].sort((a, b) => a.date - b.date);
    return {
      group,
      items: sorted.map((item, i) => ({ item, at: fraction(item.date, window), side: i % 2 === 0 ? 'above' : 'below' }) as const),
      done: sorted.filter((item) => item.state === 'done').length,
    };
  });
  return { lanes, today: fraction(today, window) };
}
