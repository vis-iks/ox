/** The model of `ox-inspector`: the heights a phone's bottom sheet rests at, and how a drag settles. Pure, no Angular. */

/** How far up the phone sheet reaches: its header alone, a share of the window, or most of it. */
export type InspectorSize = 'peek' | 'half' | 'full';

/** The sizes in order, lowest first. */
export const INSPECTOR_SIZES: readonly InspectorSize[] = ['peek', 'half', 'full'];

/** The share of the window `half` and `full` cover (`peek` is the header, measured). */
export const INSPECTOR_SHARES = { half: 0.45, full: 0.88 } as const;

/** A press that moves less than this (px) is a tap, not a drag. */
export const INSPECTOR_DRAG_PX = 6;

/** Overlays that take Escape before the inspector does (Optimus's dialog, drawer, popover, menus, select and date picker panels). */
export const INSPECTOR_OVERLAYS = '.p-dialog-mask, .p-drawer-mask, .p-popover, .p-menu-overlay, .p-contextmenu, .p-select-overlay, .p-datepicker-panel';

/** The height of `size` (px) in a window `windowHeight` px tall whose header is `peekHeight` px high. */
export function sizeHeight(size: InspectorSize, windowHeight: number, peekHeight: number): number {
  return size === 'peek' ? peekHeight : Math.round(windowHeight * INSPECTOR_SHARES[size]);
}

/** The CSS height of `size`: the header's px for `peek`, `dvh` for the others, so the sheet follows a phone's toolbars. */
export function sizeCss(size: InspectorSize, peekHeight: number): string {
  return size === 'peek' ? `${peekHeight}px` : `${INSPECTOR_SHARES[size] * 100}dvh`;
}

/** A drag's height: where it started plus how far the pointer moved up, kept between the peek and the full height. */
export function dragHeight(start: number, movedUp: number, windowHeight: number, peekHeight: number): number {
  return Math.min(sizeHeight('full', windowHeight, peekHeight), Math.max(peekHeight, start + movedUp));
}

/**
 * Where a released drag settles: of the sizes in the direction it went (a few px already mean "the
 * next one that way"), the one nearest where a flick of `velocity` (px per ms, upwards) would carry
 * it; `current` when it went nowhere.
 */
export function settleSize(current: InspectorSize, startHeight: number, height: number, velocity: number, windowHeight: number, peekHeight: number): InspectorSize {
  const aim = height + velocity * 200;
  const up = height > startHeight;
  const of = (size: InspectorSize): number => sizeHeight(size, windowHeight, peekHeight);
  const ahead = INSPECTOR_SIZES.filter((size) => (up ? of(size) > startHeight + 4 : of(size) < startHeight - 4));
  return ahead.length ? ahead.reduce((best, size) => (Math.abs(of(size) - aim) < Math.abs(of(best) - aim) ? size : best)) : current;
}

/** The size a tap on the handle goes to: the header alone opens to `half`, anything else folds to the header. */
export function toggledSize(size: InspectorSize): InspectorSize {
  return size === 'peek' ? 'half' : 'peek';
}
