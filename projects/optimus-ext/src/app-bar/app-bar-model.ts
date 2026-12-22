/** The width of the faded edge of a row of tabs that scrolls, px. */
export const TABS_FADE = 20;

/** How wide the faded edges of a scrolling row are, px: none where nothing is hidden past the edge. */
export function edgeFades(scrollLeft: number, clientWidth: number, scrollWidth: number, fade = TABS_FADE): { readonly start: number; readonly end: number } {
  const hiddenAfter = scrollWidth - clientWidth - scrollLeft;
  return { start: Math.round(Math.min(fade, Math.max(0, scrollLeft))), end: hiddenAfter > 1 ? Math.round(Math.min(fade, hiddenAfter)) : 0 };
}

/** Where to scroll a row so that the item from `left` to `right` is wholly in view, clear of the faded edges. */
export function scrollToShow(item: { readonly left: number; readonly right: number }, row: { readonly scrollLeft: number; readonly clientWidth: number }, fade = TABS_FADE): number {
  if (item.left - fade < row.scrollLeft) return Math.max(0, item.left - fade);
  if (item.right + fade > row.scrollLeft + row.clientWidth) return item.right + fade - row.clientWidth;
  return row.scrollLeft;
}

/** One row or two: where the tabs were cut off, and the window's width from which they fit on one row again. */
export interface BarRows {
  readonly stacked: boolean;
  readonly fitsFrom: number;
}
export const ONE_ROW: BarRows = { stacked: false, fitsFrom: Infinity };

/** The rows after a measurement: `short` is by how many px the tabs do not fit. It goes back to one row only once the window grew by that much, so the bar does not flip at the edge. */
export function nextRows(rows: BarRows, short: number, windowWidth: number): BarRows {
  if (rows.stacked) return windowWidth >= rows.fitsFrom ? ONE_ROW : rows;
  return short > 1 ? { stacked: true, fitsFrom: windowWidth + short } : rows;
}
