/** The model of `ox-side-sheet`: the heights a phone's bottom sheet rests at. Pure, no Angular. */

/** How far up a bottom sheet reaches: its handle and title only, half of its frame, or nearly all of it. */
export type SheetSnap = 'peek' | 'half' | 'full';

/** The snaps in order, lowest first. */
export const SHEET_SNAPS: readonly SheetSnap[] = ['peek', 'half', 'full'];

/** The height of the `peek` snap, px (a fixed height: the handle and one line). */
export const PEEK_PX = 72;
/** The heights of `half` and `full` as a share of the frame. */
export const HALF_SHARE = 0.5;
export const FULL_SHARE = 0.92;
/** A press that moves less than this (px) is a tap on the handle, not a drag. */
export const TAP_PX = 4;

/** The height of `snap`, px, in a frame `frame` px tall. */
export function snapHeight(snap: SheetSnap, frame: number): number {
  return snap === 'peek' ? PEEK_PX : frame * (snap === 'half' ? HALF_SHARE : FULL_SHARE);
}

/** The snap whose height is nearest `height` (px) in a frame `frame` px tall: where a released drag settles. */
export function nearestSnap(height: number, frame: number): SheetSnap {
  return SHEET_SNAPS.reduce((best, snap) => (Math.abs(snapHeight(snap, frame) - height) < Math.abs(snapHeight(best, frame) - height) ? snap : best));
}

/** `by` snaps up (positive) or down from `from`, kept in range. */
export function stepSnap(from: SheetSnap, by: number): SheetSnap {
  return SHEET_SNAPS[Math.max(0, Math.min(SHEET_SNAPS.length - 1, SHEET_SNAPS.indexOf(from) + by))];
}

/** A drag's height: the height it started at plus how far the pointer moved up, kept between the peek and the full height. */
export function dragHeight(start: number, movedUp: number, frame: number): number {
  return Math.max(PEEK_PX, Math.min(frame * FULL_SHARE, start + movedUp));
}
