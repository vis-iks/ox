/** The model of `ox-lightbox`: zoom, swipe, pinch, keys and the slideshow's steps. Pure, no Angular. */

/** One thing the lightbox shows. */
export interface LightboxItem {
  /** Identifies the item. */
  readonly id: string;
  /** The name, already translated or data: the bar's title and the dialog's name. */
  readonly title: string;
  /** The picture's width in pixels as it shows (after any crop or rotation the app applies); with `height` it sets the frame's shape and what 100 % means. */
  readonly width: number;
  /** The picture's height in pixels as it shows. */
  readonly height: number;
  /** The full picture's address. */
  readonly src?: string;
  /** A small picture shown at once while `src` loads, so opening an item feels instant. */
  readonly thumb?: string;
  /** The picture's text alternative; the `title` when absent. */
  readonly alt?: string;
  /** A line about the item, in the info panel. */
  readonly caption?: string;
  /** Label and value pairs for the info panel's default list. */
  readonly details?: readonly { readonly label: string; readonly value: string }[];
  /** The `oxLightboxPlayer` template plays it (a video, a recording) instead of the picture; a slideshow waits for `advance()` at its end. */
  readonly playable?: boolean;
  /** Load the picture ahead when it is a neighbour; by default when it has a `src` and is not `playable`. */
  readonly preload?: boolean;
  /** Anything the app wants back in a template. */
  readonly data?: unknown;
}

/** The most the picture zooms, as a multiple of the fit. */
export const LIGHTBOX_MAX_ZOOM = 8;
/** How far an arrow key pans a zoomed picture, px. */
export const LIGHTBOX_PAN_STEP = 40;
/** The chrome fades after this long without the pointer moving, ms. */
export const LIGHTBOX_IDLE_MS = 2_500;
/** A swipe must pass this to count, px. */
export const LIGHTBOX_SWIPE_PX = 60;
/** Two taps within this make a double tap, ms. */
export const LIGHTBOX_DOUBLE_TAP_MS = 300;
/** The seconds a slideshow's interval button steps through. */
export const LIGHTBOX_INTERVALS: readonly number[] = [3, 5, 10];

/** `value` kept between `low` and `high`. */
export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/** A zoom kept in range and rounded to a hundredth. */
export function clampZoom(value: number, max = LIGHTBOX_MAX_ZOOM): number {
  return clamp(Math.round(value * 100) / 100, 1, max);
}

/** The zoom as a percentage of the picture's own pixels (100 is 1:1), given the fitted frame's width in px; before the frame is measured, the zoom itself. */
export function zoomPercent(zoom: number, frameWidth: number, pictureWidth: number): number {
  if (!pictureWidth || !frameWidth) return Math.round(zoom * 100);
  return Math.round(((frameWidth * zoom) / pictureWidth) * 100);
}

/** The zoom at which the picture shows in its own pixels (1:1), or twice the fit when it is smaller than its frame or not measured. */
export function nativeZoom(frameWidth: number, pictureWidth: number): number {
  const native = pictureWidth && frameWidth ? pictureWidth / frameWidth : 2;
  return native > 1.05 ? native : 2;
}

/** The zoom a pinch gives: the zoom it started at, scaled by how far the fingers moved apart. */
export function pinchZoom(startZoom: number, startDistance: number, distance: number): number {
  return clampZoom((startZoom * distance) / Math.max(1, startDistance));
}

/** Where a swipe's picture follows the finger: sideways, or down only (a swipe down closes). */
export function swipeOffset(dx: number, dy: number): { readonly x: number; readonly y: number } {
  return Math.abs(dx) > Math.abs(dy) ? { x: dx, y: 0 } : { x: 0, y: Math.max(0, dy) };
}

/** How opaque the picture is while swiped down: it fades to 40 %. */
export function swipeFade(y: number): number {
  return 1 - Math.min(0.6, Math.max(0, y) / 400);
}

/** What a finished swipe asks for: the next or previous item, to close, a tap (it barely moved), or nothing. */
export function swipeOutcome(x: number, y: number): 'next' | 'previous' | 'close' | 'tap' | null {
  if (Math.abs(x) > LIGHTBOX_SWIPE_PX) return x < 0 ? 'next' : 'previous';
  if (y > LIGHTBOX_SWIPE_PX * 1.5) return 'close';
  return Math.abs(x) < 8 && y < 8 ? 'tap' : null;
}

/** What a key asks for. */
export type LightboxKeyAction =
  | { readonly kind: 'escape' }
  | { readonly kind: 'step'; readonly by: -1 | 1 }
  | { readonly kind: 'pan'; readonly x: number; readonly y: number }
  | { readonly kind: 'zoom'; readonly factor: number }
  | { readonly kind: 'fit' }
  | { readonly kind: 'native' }
  | { readonly kind: 'first' }
  | { readonly kind: 'last' }
  | { readonly kind: 'info' }
  | { readonly kind: 'slideshow' };

/**
 * What `key` asks for, or `null` for a key that is not the lightbox's (leave it to the page).
 * Arrows go to the previous and next item, and pan a zoomed picture instead; Up and Down only pan.
 */
export function lightboxKey(key: string, zoomed: boolean): LightboxKeyAction | null {
  switch (key) {
    case 'Escape':
      return { kind: 'escape' };
    case 'ArrowLeft':
      return zoomed ? { kind: 'pan', x: LIGHTBOX_PAN_STEP, y: 0 } : { kind: 'step', by: -1 };
    case 'ArrowRight':
      return zoomed ? { kind: 'pan', x: -LIGHTBOX_PAN_STEP, y: 0 } : { kind: 'step', by: 1 };
    case 'ArrowUp':
      return zoomed ? { kind: 'pan', x: 0, y: LIGHTBOX_PAN_STEP } : null;
    case 'ArrowDown':
      return zoomed ? { kind: 'pan', x: 0, y: -LIGHTBOX_PAN_STEP } : null;
    case '+':
    case '=':
      return { kind: 'zoom', factor: 1.25 };
    case '-':
      return { kind: 'zoom', factor: 0.8 };
    case '0':
      return { kind: 'fit' };
    case '1':
      return { kind: 'native' };
    case 'Home':
      return { kind: 'first' };
    case 'End':
      return { kind: 'last' };
    case 'i':
    case 'I':
      return { kind: 'info' };
    case 'p':
    case 'P':
      return { kind: 'slideshow' };
    default:
      return null;
  }
}

/** The item a slideshow moves on to: the next, round to the first at the end (a slideshow), or `null` at the end of a plain list. */
export function advanceTo(index: number, count: number, slideshow: boolean): number | null {
  if (count <= 0) return null;
  if (index >= count - 1) return slideshow ? 0 : null;
  return index + 1;
}

/** The interval after `current` in `intervals`, round to the first. */
export function nextInterval(current: number, intervals: readonly number[] = LIGHTBOX_INTERVALS): number {
  return intervals[(intervals.indexOf(current) + 1) % intervals.length];
}
