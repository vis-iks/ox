/** A window onto a picture, in the picture's own pixels. */
export interface ImageCropRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The largest zoom of the crop view by default: 1 shows the whole picture, 6 a sixth of it. */
export const IMAGE_CROP_MAX_ZOOM = 6;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/**
 * The window onto a `width × height` picture at `zoom` around `centre`. At zoom 1 it is the largest
 * window of the `aspect` (width over height; 1 is a square) that fits the picture; zooming divides
 * its sides. It never leaves the picture, so a round or rectangular window is always full.
 */
export function imageCropRect(
  width: number,
  height: number,
  zoom: number,
  centre: { readonly x: number; readonly y: number },
  aspect = 1,
  maxZoom: number = IMAGE_CROP_MAX_ZOOM,
): ImageCropRect {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const ratio = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const baseWidth = w / h >= ratio ? h * ratio : w;
  const baseHeight = w / h >= ratio ? h : w / ratio;
  const z = clamp(zoom, 1, Math.max(1, maxZoom));
  const cropWidth = baseWidth / z;
  const cropHeight = baseHeight / z;
  return {
    x: clamp(centre.x - cropWidth / 2, 0, Math.max(0, width - cropWidth)),
    y: clamp(centre.y - cropHeight / 2, 0, Math.max(0, height - cropHeight)),
    width: cropWidth,
    height: cropHeight,
  };
}

/** The centre of a crop window. */
export function imageCropCentre(rect: ImageCropRect): { x: number; y: number } {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
