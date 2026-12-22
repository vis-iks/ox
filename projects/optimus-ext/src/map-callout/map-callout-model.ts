/**
 * Where a callout — a card with a tail pinned to a point on a map — goes, given where its point is
 * on screen now (`MapLibreController.project`), its size and the map's. Pure, so the same answer
 * comes out frame after frame while the point moves, and it is testable without a map.
 *
 * Above or below the point (the tail on the facing edge), or beside it (`left`/`right`, centred on
 * it). Above/below, the card opens to the right of the point (`start`: the tail near its left edge),
 * to the left (`end`) or `center`ed on it; `auto` opens towards the middle of the map. A side that
 * does not fit gives way to the other, then the card is held inside the map; the tail keeps
 * pointing at the point.
 */

/** The side of the point the card goes. */
export type CalloutSide = 'above' | 'below' | 'left' | 'right';
/** Above or below: which way the card opens from its point. */
export type CalloutAlign = 'start' | 'center' | 'end';

/** What `placeCallout` needs: the point, the card and the map, in pixels. */
export interface CalloutPlacementInput {
  /** The point, px from the map's top left. */
  readonly anchor: { readonly x: number; readonly y: number };
  /** The card's own size, px. */
  readonly size: { readonly width: number; readonly height: number };
  /** The map's size, px. */
  readonly frame: { readonly width: number; readonly height: number };
  /** The side wanted; `auto` (default) is above, below when that runs off the top. */
  readonly side?: CalloutSide | 'auto';
  /** Above/below: which way the card opens from its point; `auto` (default) towards the map's middle. */
  readonly align?: CalloutAlign | 'auto';
  /** Px between the point and the card (the tail fits in it). 16 by default. */
  readonly gap?: number;
  /** Px kept free between the card and the map's edge. 8 by default. */
  readonly margin?: number;
  /** Px from the card's edge to the tail's centre when it opens from its point (`start`/`end`), and the closest the tail gets to a corner. 18 by default. */
  readonly tailInset?: number;
}

/** Where the card goes. */
export interface CalloutPlacement {
  readonly side: CalloutSide;
  /** The card's top-left corner, px from the map's top left (whole px). */
  readonly x: number;
  readonly y: number;
  /** The tail's centre along the edge facing the point: px from the card's left (above/below) or top (left/right). */
  readonly tail: number;
}

/** Where the card goes: its side, its top-left corner and where its tail points. See the top of this file for the rules. */
export function placeCallout(input: CalloutPlacementInput): CalloutPlacement {
  const { anchor, size, frame } = input;
  const gap = input.gap ?? 16;
  const margin = input.margin ?? 8;
  const inset = input.tailInset ?? 18;
  const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, Math.max(min, max)));
  const fits: Record<CalloutSide, boolean> = {
    above: anchor.y - gap - size.height >= margin,
    below: anchor.y + gap + size.height <= frame.height - margin,
    left: anchor.x - gap - size.width >= margin,
    right: anchor.x + gap + size.width <= frame.width - margin,
  };
  const wanted = input.side ?? 'auto';
  const opposite: Record<CalloutSide, CalloutSide> = { above: 'below', below: 'above', left: 'right', right: 'left' };
  let side: CalloutSide;
  if (wanted === 'auto') side = fits.above || !fits.below ? 'above' : 'below';
  else side = fits[wanted] || !fits[opposite[wanted]] ? wanted : opposite[wanted];
  // Above with no room either way: below, so the card is read from its top.
  if (side === 'above' && !fits.above && !fits.below && anchor.y < frame.height / 2) side = 'below';

  if (side === 'left' || side === 'right') {
    const x = side === 'left' ? anchor.x - gap - size.width : anchor.x + gap;
    const y = clamp(anchor.y - size.height / 2, margin, frame.height - margin - size.height);
    return { side, x: Math.round(x), y: Math.round(y), tail: Math.round(clamp(anchor.y - y, inset, size.height - inset)) };
  }

  const leftOf = (align: CalloutAlign): number => (align === 'start' ? anchor.x - inset : align === 'end' ? anchor.x + inset - size.width : anchor.x - size.width / 2);
  const inFrame = (align: CalloutAlign): boolean => leftOf(align) >= margin && leftOf(align) + size.width <= frame.width - margin;
  const wantedAlign = input.align ?? 'auto';
  let align: CalloutAlign = wantedAlign === 'auto' ? (anchor.x > frame.width / 2 ? 'end' : 'start') : wantedAlign;
  if (!inFrame(align) && align !== 'center') {
    const other: CalloutAlign = align === 'start' ? 'end' : 'start';
    if (inFrame(other)) align = other;
  }
  const x = clamp(leftOf(align), margin, frame.width - margin - size.width);
  const wantedY = side === 'above' ? anchor.y - gap - size.height : anchor.y + gap;
  // No room above or below (a tall card on a short map): held inside the map, never cut off.
  const y = fits.above || fits.below ? wantedY : clamp(wantedY, margin, frame.height - margin - size.height);
  return { side, x: Math.round(x), y: Math.round(y), tail: Math.round(clamp(anchor.x - x, inset, size.width - inset)) };
}
