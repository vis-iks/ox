import type { Map as MapLibreMap } from 'maplibre-gl';
import { drawMarkerGlyph, markerGlyphOf } from './marker-glyphs';

/** What a marker image is: a `disc` (the point is its middle), a `pin` (the point is its tip), a `cluster` (a bigger disc with a count) or an `arrow` pointing east (a layer rotates it along a line). */
export type MarkerShape = 'disc' | 'pin' | 'cluster' | 'arrow';

/** Everything a marker image shows, with the colours resolved (a canvas cannot read CSS variables). */
export interface MarkerImageSpec {
  readonly shape: MarkerShape;
  /** An icon name the glyph registry knows (`pi-heart`), or `''` for none. */
  readonly icon: string;
  /** A short text in the middle: a number or a count. Without an icon only; `''` for none. */
  readonly text: string;
  readonly fill: string;
  readonly stroke: string;
  /** Colour of the icon and the text. */
  readonly ink: string;
  /** Pins only: a soft ring in the fill's colour around the pin, so it stands out above the pins under it. */
  readonly halo: boolean;
}

const PREFIX = 'ox-marker';
const PIXEL_RATIO = 2;
/** The disc's canvas in CSS pixels: the disc in the middle. */
const DISC_SIZE = 40;
const DISC_RADIUS = 12;
const ICON_SIZE = 16;
/** The pin in CSS pixels: a disc on a point, the point at the bottom middle. */
const PIN_WIDTH = 30;
const PIN_HEIGHT = 38;
const PIN_RADIUS = 13;
/** How far a haloed pin's canvas reaches past the pin on every side: its tip sits that far above the image's bottom edge, so its layer moves it down by as much. */
export const MARKER_PIN_HALO = 4;
const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** A disc's radius in CSS pixels: the disc of a plain marker, a cluster's grows with the digits of its count. */
export function markerRadius(spec: Pick<MarkerImageSpec, 'shape' | 'text'>): number {
  return spec.shape === 'cluster' ? 13 + Math.min(spec.text.length, 4) * 2 : DISC_RADIUS;
}

const clean = (text: string): string => text.replaceAll('|', ' ');

/** The map image id that spells a marker out (`ox-marker|disc|pi-heart||rgba(…)|…`), so a layer can ask for it by name. */
export function markerImageId(spec: MarkerImageSpec): string {
  return [PREFIX, spec.shape, spec.icon, spec.text, spec.fill, spec.stroke, spec.ink, spec.halo ? 'halo' : ''].map(clean).join('|');
}

/** The spec an image id spells out, `null` for an id that is not a marker's. */
export function parseMarkerImageId(id: string): MarkerImageSpec | null {
  const parts = id.split('|');
  if (parts.length !== 8 || parts[0] !== PREFIX || !['disc', 'pin', 'cluster', 'arrow'].includes(parts[1])) return null;
  const [, shape, icon, text, fill, stroke, ink, halo] = parts;
  return { shape: shape as MarkerShape, icon, text, fill, stroke, ink, halo: halo === 'halo' };
}

/** The image a spec draws, `null` where there is no canvas. Pure drawing, no map. */
export function drawMarkerImage(spec: MarkerImageSpec): ImageData | null {
  return spec.shape === 'pin' ? drawPin(spec) : spec.shape === 'arrow' ? drawArrow(spec) : drawDisc(spec);
}

function canvasOf(width: number, height: number): { readonly canvas: HTMLCanvasElement; readonly context: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * PIXEL_RATIO);
  canvas.height = Math.ceil(height * PIXEL_RATIO);
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.scale(PIXEL_RATIO, PIXEL_RATIO);
  return { canvas, context };
}

function drawDisc(spec: MarkerImageSpec): ImageData | null {
  const radius = markerRadius(spec);
  const size = Math.max(DISC_SIZE, (radius + 6) * 2);
  const surface = canvasOf(size, size);
  if (!surface) return null;
  const { canvas, context } = surface;
  const centre = size / 2;
  context.beginPath();
  context.arc(centre, centre, radius, 0, Math.PI * 2);
  context.fillStyle = spec.fill;
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = spec.stroke;
  context.stroke();
  const glyph = spec.icon && spec.shape !== 'cluster' ? markerGlyphOf(spec.icon) : null;
  if (glyph) drawMarkerGlyph(context, glyph, centre - ICON_SIZE / 2, centre - ICON_SIZE / 2, ICON_SIZE, spec.ink);
  else if (spec.text) {
    context.fillStyle = spec.ink;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 ${spec.shape === 'cluster' ? 12 : 11}px ${FONT_FAMILY}`;
    context.fillText(spec.text, centre, centre + 0.5);
  }
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function drawArrow(spec: MarkerImageSpec): ImageData | null {
  const size = 16;
  const surface = canvasOf(size, size);
  if (!surface) return null;
  const { canvas, context } = surface;
  context.beginPath();
  context.moveTo(size - 3, size / 2);
  context.lineTo(4, size / 2 - 5);
  context.lineTo(7, size / 2);
  context.lineTo(4, size / 2 + 5);
  context.closePath();
  context.lineJoin = 'round';
  context.fillStyle = spec.fill;
  context.fill();
  context.lineWidth = 1.5;
  context.strokeStyle = spec.stroke;
  context.stroke();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function drawPin(spec: MarkerImageSpec): ImageData | null {
  const margin = spec.halo ? MARKER_PIN_HALO : 0;
  const surface = canvasOf(PIN_WIDTH + margin * 2, PIN_HEIGHT + margin * 2);
  if (!surface) return null;
  const { canvas, context } = surface;
  const cx = margin + PIN_WIDTH / 2;
  const cy = margin + PIN_RADIUS + 1.5;
  const tip = margin + PIN_HEIGHT - 1.5;
  // Where the sides leave the disc towards the tip.
  const spread = Math.acos(PIN_RADIUS / (tip - cy));
  context.beginPath();
  context.moveTo(cx, tip);
  context.arc(cx, cy, PIN_RADIUS, Math.PI / 2 - spread, Math.PI / 2 + spread, true);
  context.closePath();
  context.lineJoin = 'round';
  if (spec.halo) {
    context.save();
    context.globalAlpha = 0.35;
    context.lineWidth = 2 + MARKER_PIN_HALO * 2;
    context.strokeStyle = spec.fill;
    context.stroke();
    context.restore();
  }
  context.fillStyle = spec.fill;
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = spec.stroke;
  context.stroke();
  const glyph = spec.icon ? markerGlyphOf(spec.icon) : null;
  if (glyph) drawMarkerGlyph(context, glyph, cx - ICON_SIZE / 2, cy - ICON_SIZE / 2, ICON_SIZE, spec.ink);
  else if (spec.text) {
    context.fillStyle = spec.ink;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 12px ${FONT_FAMILY}`;
    context.fillText(spec.text, cx, cy + 0.5);
  }
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** The maps that already answer for missing marker images. */
const installed = new WeakSet<MapLibreMap>();

/**
 * Makes the map draw any `ox-marker|…` image a layer asks for (`markerImageId`), the moment the style
 * needs it and synchronously: nothing is awaited, so no request outlives the map. Once per map, however
 * many parts call it (markers, routes). A map has one such resolver: the one installed here replaces
 * another that was set on the same map.
 */
export function installMarkerImages(map: MapLibreMap): void {
  if (installed.has(map)) return;
  installed.add(map);
  let removed = false;
  map.once('remove', () => (removed = true));
  map.setMissingStyleImageResolver((id) => {
    if (removed || map.hasImage(id)) return;
    const spec = parseMarkerImageId(id);
    const image = spec ? drawMarkerImage(spec) : null;
    if (image) map.addImage(id, image, { pixelRatio: PIXEL_RATIO });
  });
}
