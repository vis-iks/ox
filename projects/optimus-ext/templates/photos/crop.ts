import type { Frame } from './model';

/** Which side of the frame is held: a corner has two, `move` takes all of it. */
export type Handle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw' | 'move';
export const HANDLES: readonly { readonly id: Handle; readonly name: string }[] = [
  { id: 'nw', name: 'Top left corner' }, { id: 'n', name: 'Top side' }, { id: 'ne', name: 'Top right corner' }, { id: 'e', name: 'Right side' },
  { id: 'se', name: 'Bottom right corner' }, { id: 's', name: 'Bottom side' }, { id: 'sw', name: 'Bottom left corner' }, { id: 'w', name: 'Left side' },
];
/** The smallest piece you can cut out. */
export const LEAST = 0.08;
const within = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), Math.max(low, high));

/**
 * The frame after pulling a handle by a share of the picture. With a `shape` (width : height of the frame, in shares of the
 * picture) it keeps that, and grows from the corner or side across from the one you hold.
 */
export function pull(frame: Frame, handle: Handle, dx: number, dy: number, shape: number | null = null): Frame {
  if (handle === 'move') return { ...frame, x: within(frame.x + dx, 0, 1 - frame.w), y: within(frame.y + dy, 0, 1 - frame.h) };
  let [left, top, right, bottom] = [frame.x, frame.y, frame.x + frame.w, frame.y + frame.h];
  if (handle.includes('w')) left = within(left + dx, 0, right - LEAST);
  if (handle.includes('e')) right = within(right + dx, left + LEAST, 1);
  if (handle.includes('n')) top = within(top + dy, 0, bottom - LEAST);
  if (handle.includes('s')) bottom = within(bottom + dy, top + LEAST, 1);
  if (!shape) return { x: left, y: top, w: right - left, h: bottom - top };

  const wide = handle === 'n' || handle === 's' ? (bottom - top) * shape : right - left;
  // Where it stands still: across from the hand, or in the middle for a side.
  const [px, py] = [handle.includes('w') ? 1 : handle.includes('e') ? 0 : 0.5, handle.includes('n') ? 1 : handle.includes('s') ? 0 : 0.5];
  const [fx, fy] = [frame.x + frame.w * px, frame.y + frame.h * py];
  const room = Math.min(px ? fx / px : Infinity, px < 1 ? (1 - fx) / (1 - px) : Infinity, (py ? fy / py : Infinity) * shape, (py < 1 ? (1 - fy) / (1 - py) : Infinity) * shape);
  const w = within(wide, Math.max(LEAST, LEAST * shape), room);
  const h = w / shape;
  return { x: fx - w * px, y: fy - h * py, w, h };
}
/** The largest frame of a shape that fits, with its middle where the old one had it as far as that goes. */
export function fitted(frame: Frame, shape: number | null): Frame {
  if (!shape) return frame;
  const w = Math.min(1, shape);
  const h = w / shape;
  return { x: within(frame.x + frame.w / 2 - w / 2, 0, 1 - w), y: within(frame.y + frame.h / 2 - h / 2, 0, 1 - h), w, h };
}
/** The same piece of the picture after a quarter turn to the right. */
export const turnFrame = ({ x, y, w, h }: Frame): Frame => ({ x: 1 - y - h, y: x, w: h, h: w });
export const flipFrame = ({ x, y, w, h }: Frame): Frame => ({ x: 1 - x - w, y, w, h });
