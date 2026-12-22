/**
 * The justified layout of `ox-justified-grid`, pure: items in rows whose heights are chosen
 * so each row fills the width exactly at the items' own aspect ratios (as Google Photos and Immich
 * lay out a timeline), grouped under month and day headings. Positions are pixels from the top
 * left of the content; the component draws only what is near the viewport.
 */

/** One item to lay out: its size (any unit, only the ratio counts) and when it was taken. */
export interface JustifiedItem {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  /** Epoch milliseconds, for the grouping; ignored with `groupBy: 'none'`. */
  readonly at: number;
}

export type JustifiedGrouping = 'day' | 'month' | 'none';

export interface JustifiedOptions {
  /** The rows aim for this height and are never more than a third taller. */
  readonly rowHeight: number;
  readonly gap: number;
  readonly groupBy: JustifiedGrouping;
  /** Height of a month heading and of a day heading. */
  readonly monthHeader: number;
  readonly dayHeader: number;
  /** How a picture is clamped for the layout: a panorama is not drawn 10 rows wide. */
  readonly minAspect: number;
  readonly maxAspect: number;
}

export const JUSTIFIED_DEFAULTS: JustifiedOptions = { rowHeight: 220, gap: 4, groupBy: 'day', monthHeader: 52, dayHeader: 40, minAspect: 0.5, maxAspect: 3 };

export interface JustifiedTile {
  /** Index into the items. */
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** The row's number, for moving up and down with the keyboard. */
  readonly row: number;
}

export interface JustifiedHeader {
  readonly kind: 'month' | 'day';
  /** `2026-10` or `2026-10-23` (local time). */
  readonly key: string;
  /** The first item's time. */
  readonly at: number;
  readonly y: number;
  readonly height: number;
  /** The items under it: `[from, to)`. */
  readonly from: number;
  readonly to: number;
}

export interface JustifiedMonth {
  readonly key: string;
  readonly at: number;
  /** Where its heading (or first row) starts. */
  readonly top: number;
  readonly count: number;
}

export interface JustifiedLayout {
  readonly tiles: readonly JustifiedTile[];
  readonly headers: readonly JustifiedHeader[];
  readonly months: readonly JustifiedMonth[];
  /** The first tile index of each row. */
  readonly rows: readonly number[];
  readonly height: number;
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** `2026-10` of a local time. */
export function monthKey(at: number): string {
  const date = new Date(at);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** `2026-10-23` of a local time. */
export function dayKey(at: number): string {
  const date = new Date(at);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Places the items in rows that fill `width` px, with headings per `groupBy`; positions are px from the top left of the content, and nothing with a width of 0 or no items. */
export function justifiedLayout(items: readonly JustifiedItem[], width: number, partial: Partial<JustifiedOptions> = {}): JustifiedLayout {
  const options = { ...JUSTIFIED_DEFAULTS, ...partial };
  const tiles: JustifiedTile[] = [];
  const headers: JustifiedHeader[] = [];
  const months: JustifiedMonth[] = [];
  const rows: number[] = [];
  if (width <= 0 || items.length === 0) return { tiles, headers, months, rows, height: 0 };
  const { gap, rowHeight } = options;
  const maxHeight = rowHeight * 1.34;
  let y = 0;
  let rowNumber = 0;

  const aspect = (item: JustifiedItem): number => {
    const ratio = item.height > 0 ? item.width / item.height : 1;
    return Math.min(options.maxAspect, Math.max(options.minAspect, ratio));
  };

  /** Lays out items `[from, to)` as rows starting at `y`. */
  const layRows = (from: number, to: number): void => {
    let start = from;
    while (start < to) {
      let sum = 0;
      let end = start;
      let height = rowHeight;
      let full = false;
      // Take items until the row, filled to the width, is no taller than the target.
      while (end < to) {
        sum += aspect(items[end]);
        end++;
        height = (width - gap * (end - start - 1)) / sum;
        if (height <= rowHeight) {
          full = true;
          break;
        }
      }
      // The group's last row, not full: the target height, left-aligned (never stretched).
      if (!full) height = Math.min(height, rowHeight, maxHeight);
      rows.push(tiles.length);
      let x = 0;
      for (let i = start; i < end; i++) {
        const w = full && i === end - 1 ? width - x : aspect(items[i]) * height;
        tiles.push({ index: i, x, y, width: Math.max(1, w), height, row: rowNumber });
        x += w + gap;
      }
      rowNumber++;
      y += height + gap;
      start = end;
    }
  };

  if (options.groupBy === 'none') {
    layRows(0, items.length);
    return { tiles, headers, months, rows, height: Math.max(0, y - gap) };
  }

  let i = 0;
  while (i < items.length) {
    const month = monthKey(items[i].at);
    let monthEnd = i;
    while (monthEnd < items.length && monthKey(items[monthEnd].at) === month) monthEnd++;
    months.push({ key: month, at: items[i].at, top: y, count: monthEnd - i });
    headers.push({ kind: 'month', key: month, at: items[i].at, y, height: options.monthHeader, from: i, to: monthEnd });
    y += options.monthHeader;
    if (options.groupBy === 'month') layRows(i, monthEnd);
    else {
      let d = i;
      while (d < monthEnd) {
        const day = dayKey(items[d].at);
        let dayEnd = d;
        while (dayEnd < monthEnd && dayKey(items[dayEnd].at) === day) dayEnd++;
        headers.push({ kind: 'day', key: day, at: items[d].at, y, height: options.dayHeader, from: d, to: dayEnd });
        y += options.dayHeader;
        layRows(d, dayEnd);
        d = dayEnd;
      }
    }
    y += gap * 2;
    i = monthEnd;
  }
  return { tiles, headers, months, rows, height: Math.max(0, y - gap * 3) };
}

/** The index of the first entry whose bottom (`y + height`) is below `top` (binary search on y-sorted entries). */
export function firstBelow(entries: readonly { readonly y: number; readonly height: number }[], top: number): number {
  let low = 0;
  let high = entries.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (entries[mid].y + entries[mid].height < top) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The entries overlapping `[top, bottom]`, in order. */
export function entriesBetween<T extends { readonly y: number; readonly height: number }>(entries: readonly T[], top: number, bottom: number): readonly T[] {
  const out: T[] = [];
  for (let i = firstBelow(entries, top); i < entries.length && entries[i].y <= bottom; i++) out.push(entries[i]);
  return out;
}

/** The tile in the row above or below (`step` ±1) whose middle is closest to this one's. */
export function tileAcross(layout: JustifiedLayout, tileIndex: number, step: 1 | -1): number {
  const tile = layout.tiles[tileIndex];
  if (!tile) return tileIndex;
  const row = tile.row + step;
  if (row < 0 || row >= layout.rows.length) return tileIndex;
  const start = layout.rows[row];
  const end = row + 1 < layout.rows.length ? layout.rows[row + 1] : layout.tiles.length;
  const middle = tile.x + tile.width / 2;
  let best = start;
  for (let i = start; i < end; i++) {
    const candidate = layout.tiles[i];
    const bestTile = layout.tiles[best];
    if (Math.abs(candidate.x + candidate.width / 2 - middle) < Math.abs(bestTile.x + bestTile.width / 2 - middle)) best = i;
  }
  return best;
}

/** Ids from `a` to `b` (indexes into `ids`), both included, in order. */
export function idRange(ids: readonly string[], a: number, b: number): readonly string[] {
  const [from, to] = a <= b ? [a, b] : [b, a];
  return ids.slice(Math.max(0, from), Math.min(ids.length, to + 1));
}
