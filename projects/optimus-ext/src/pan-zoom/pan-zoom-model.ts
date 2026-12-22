/**
 * Pan and zoom geometry, as pure functions. A `Viewport` maps world coordinates (a layout's) to
 * screen coordinates inside the surface: `screen = world * k + (x, y)`.
 */

/** A position, in world or screen pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A width and a height in pixels. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** A rectangle: its top-left corner and its size. */
export interface Bounds extends Point, Size {}

/** Where the world is on the surface: its offset in screen pixels and its scale. */
export interface Viewport {
  readonly x: number;
  readonly y: number;
  /** Scale: 1 is 100 %. */
  readonly k: number;
}

/** The smallest and the largest scale a viewer can reach. */
export interface ZoomLimits {
  readonly min: number;
  readonly max: number;
}

/** The world as it is: no offset, 100 %. */
export const IDENTITY: Viewport = { x: 0, y: 0, k: 1 };
/** 20 % to 300 %. */
export const DEFAULT_ZOOM_LIMITS: ZoomLimits = { min: 0.2, max: 3 };
/** One press of a zoom button, one wheel notch is a fraction of it. */
export const ZOOM_STEP = 1.25;

/** `value` held between `min` and `max`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Zoom by `factor`, keeping the screen point `at` over the same world point. */
export function zoomAt(view: Viewport, factor: number, at: Point, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): Viewport {
  const k = clamp(view.k * factor, limits.min, limits.max);
  const ratio = k / view.k;
  return { k, x: at.x - (at.x - view.x) * ratio, y: at.y - (at.y - view.y) * ratio };
}

/** Zoom about the canvas centre (the zoom buttons). */
export function zoomCentered(view: Viewport, factor: number, size: Size, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): Viewport {
  return zoomAt(view, factor, { x: size.width / 2, y: size.height / 2 }, limits);
}

/** The view moved by `dx` and `dy` screen pixels. */
export function panBy(view: Viewport, dx: number, dy: number): Viewport {
  return { ...view, x: view.x + dx, y: view.y + dy };
}

/**
 * The viewport that shows all of `bounds` centred, with `padding` px around, zoomed within
 * `limits` (at most 100 % by default). When the zoom floor keeps it from fitting, the content
 * starts at the top-left padding instead, so its beginning is on screen.
 */
export function fitBounds(bounds: Bounds, size: Size, padding = 24, limits: ZoomLimits = { min: DEFAULT_ZOOM_LIMITS.min, max: 1 }): Viewport {
  if (bounds.width <= 0 || bounds.height <= 0 || size.width <= 0 || size.height <= 0) return IDENTITY;
  const availableWidth = Math.max(1, size.width - 2 * padding);
  const availableHeight = Math.max(1, size.height - 2 * padding);
  const k = clamp(Math.min(availableWidth / bounds.width, availableHeight / bounds.height), limits.min, limits.max);
  const x = bounds.width * k > availableWidth ? padding : (size.width - bounds.width * k) / 2;
  const y = bounds.height * k > availableHeight ? padding : (size.height - bounds.height * k) / 2;
  return { k, x: x - bounds.x * k, y: y - bounds.y * k };
}

/** The viewport that puts world point `point` at the canvas centre, at the same zoom. */
export function centerOn(view: Viewport, point: Point, size: Size): Viewport {
  return { k: view.k, x: size.width / 2 - point.x * view.k, y: size.height / 2 - point.y * view.k };
}

/** The world rectangle the canvas currently shows (the minimap's viewport frame). */
export function visibleWorld(view: Viewport, size: Size): Bounds {
  return { x: -view.x / view.k, y: -view.y / view.k, width: size.width / view.k, height: size.height / view.k };
}

/** Pan the least needed so world rectangle `rect` is inside the canvas with `margin` px to spare. */
export function revealBounds(view: Viewport, rect: Bounds, size: Size, margin = 16): Viewport {
  const left = rect.x * view.k + view.x;
  const top = rect.y * view.k + view.y;
  const right = left + rect.width * view.k;
  const bottom = top + rect.height * view.k;
  let dx = 0;
  let dy = 0;
  if (left < margin) dx = margin - left;
  else if (right > size.width - margin) dx = size.width - margin - right;
  if (top < margin) dy = margin - top;
  else if (bottom > size.height - margin) dy = size.height - margin - bottom;
  return dx === 0 && dy === 0 ? view : panBy(view, dx, dy);
}

/** The smallest rectangle around all of `rects` (zero size when there are none). */
export function boundsOf(rects: readonly Bounds[]): Bounds {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const rect of rects) {
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** The wheel delta (`deltaY`, pixels) as a zoom factor: one notch (~100 px) is a fifth of a step. */
export function wheelFactor(deltaY: number): number {
  return Math.pow(ZOOM_STEP, clamp(-deltaY / 100, -3, 3) * 0.6);
}

/** Two fingers on the surface, in screen pixels relative to it. */
export type Pinch = readonly [Point, Point];

/**
 * The view after two fingers moved from `from` to `to`, starting at `origin`: the world point under
 * the first midpoint ends up under the second (so a pinch zooms and pans at once), the scale follows
 * the change in distance, held within `limits`.
 */
export function pinchView(origin: Viewport, from: Pinch, to: Pinch, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): Viewport {
  const before = Math.hypot(from[0].x - from[1].x, from[0].y - from[1].y);
  const after = Math.hypot(to[0].x - to[1].x, to[0].y - to[1].y);
  const start = { x: (from[0].x + from[1].x) / 2, y: (from[0].y + from[1].y) / 2 };
  const end = { x: (to[0].x + to[1].x) / 2, y: (to[0].y + to[1].y) / 2 };
  const k = clamp(before > 0 ? origin.k * (after / before) : origin.k, limits.min, limits.max);
  const ratio = k / origin.k;
  return { k, x: end.x - (start.x - origin.x) * ratio, y: end.y - (start.y - origin.y) * ratio };
}

/** How far an arrow key pans, in screen pixels (five times as far with Shift). */
export const PAN_KEY_STEP = 48;

/** The view panned by an arrow key (the content moves the way the key points at, as a scroll does the other way), or `null` for another key. */
export function panByKey(view: Viewport, key: string, step = PAN_KEY_STEP): Viewport | null {
  switch (key) {
    case 'ArrowLeft':
      return panBy(view, step, 0);
    case 'ArrowRight':
      return panBy(view, -step, 0);
    case 'ArrowUp':
      return panBy(view, 0, step);
    case 'ArrowDown':
      return panBy(view, 0, -step);
    default:
      return null;
  }
}

/** One shape on a minimap: a rectangle in world coordinates and, optionally, its colour. */
export interface MinimapItem {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** A CSS colour (an Optimus variable). */
  readonly tone?: string;
}

/** The minimap's size in pixels. */
export const MINIMAP_SIZE: Size = { width: 160, height: 100 };

/**
 * The world rectangle a minimap shows: all the items and the visible area, padded, grown to the
 * minimap's aspect so nothing is stretched.
 */
export function minimapWorld(items: readonly Bounds[], visible: Bounds, size: Size = MINIMAP_SIZE): Bounds {
  const all = boundsOf([boundsOf(items), visible].filter((b) => b.width > 0 && b.height > 0));
  const pad = Math.max(all.width, all.height) * 0.05;
  const padded = { x: all.x - pad, y: all.y - pad, width: all.width + 2 * pad, height: all.height + 2 * pad };
  const aspect = size.width / size.height;
  if (padded.width / padded.height > aspect) {
    const height = padded.width / aspect;
    return { ...padded, y: padded.y - (height - padded.height) / 2, height };
  }
  const width = padded.height * aspect;
  return { ...padded, x: padded.x - (width - padded.width) / 2, width };
}

/** The world point under a press at `fraction` (0 to 1 across and down) of a minimap that shows `world`. */
export function minimapPoint(world: Bounds, fraction: Point): Point {
  return { x: world.x + fraction.x * world.width, y: world.y + fraction.y * world.height };
}
