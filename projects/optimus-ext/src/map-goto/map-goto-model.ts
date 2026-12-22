import { type CoordinateOrder, type CoordinateProblem, type LngLat, type LngLatBox, type MapFrame, parseCoordinates, type StoredCamera } from 'optimus-ext/geo';

/** Where to go: a point (with the zoom to show it at), an area, or a saved view (a stored camera, with the area it showed). */
export type GotoTarget =
  | { readonly position: LngLat; readonly zoom?: number }
  | { readonly box: LngLatBox }
  | { readonly view: StoredCamera };

/** A place the field offers, to type the name of. */
export interface GotoPlace {
  readonly id: string;
  /** What is typed to find it, and what is shown. Already translated. */
  readonly label: string;
  /** A second line ("Province of Utrecht"). */
  readonly detail?: string;
  readonly target: GotoTarget;
}

/** What went wrong when text is not somewhere to go: a coordinate problem, or text that names no place. */
export type GotoProblem = CoordinateProblem | 'noPlace';

/** Where the text says to go, or why it does not. */
export type GotoResolution =
  | { readonly ok: true; readonly kind: 'coordinates'; readonly position: LngLat; readonly target: GotoTarget; readonly assumed: boolean; readonly format: 'decimal' | 'dms' }
  | { readonly ok: true; readonly kind: 'place'; readonly place: GotoPlace; readonly target: GotoTarget }
  | { readonly ok: false; readonly reason: GotoProblem };

/** Text with its accents and case taken off, to compare names the way people type them. */
export function plain(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Whether text is an attempt at coordinates (has a digit) rather than a name. */
export function looksLikeCoordinates(text: string): boolean {
  return /\d/.test(text);
}

/** The places whose label (or detail) holds every word typed, those that start with it first, then by label; at most `limit`. */
export function matchPlaces(places: readonly GotoPlace[], text: string, limit = 8): readonly GotoPlace[] {
  const words = plain(text).split(' ').filter(Boolean);
  if (!words.length) return places.slice(0, limit);
  const rank = (place: GotoPlace): number => (plain(place.label).startsWith(words[0]) ? 0 : 1);
  return places
    .filter((place) => {
      const haystack = plain(`${place.label} ${place.detail ?? ''}`);
      return words.every((word) => haystack.includes(word));
    })
    .sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label))
    .slice(0, limit);
}

/**
 * What a text says. A place wins when the text is its name exactly (accents and case aside); text with
 * a digit is read as coordinates (`parseCoordinates`: decimal or degrees-minutes-seconds, with letters
 * or signs, latitude first unless the numbers say otherwise); other text goes to the one place that
 * holds it, and says `noPlace` when there is none or several.
 */
export function resolveGoto(text: string, places: readonly GotoPlace[] = [], order: CoordinateOrder = 'lat-lon', pointZoom?: number): GotoResolution {
  const typed = plain(text);
  if (!typed) return { ok: false, reason: 'empty' };
  const named = places.find((place) => plain(place.label) === typed);
  if (named) return { ok: true, kind: 'place', place: named, target: named.target };
  if (looksLikeCoordinates(text)) {
    const parsed = parseCoordinates(text, order);
    if (!parsed.ok) return parsed;
    return { ok: true, kind: 'coordinates', position: parsed.position, target: { position: parsed.position, ...(pointZoom === undefined ? {} : { zoom: pointZoom }) }, assumed: parsed.assumed, format: parsed.format };
  }
  const found = matchPlaces(places, text, 2);
  if (found.length === 1) return { ok: true, kind: 'place', place: found[0], target: found[0].target };
  return { ok: false, reason: places.length ? 'noPlace' : 'format' };
}

/** The camera that shows a target: what `MapLibreController.frameCamera` takes. A point goes to `pointZoom` unless it names its own; an area is fitted (`fallbackZoom` only if the map cannot). */
export function frameOfTarget(target: GotoTarget, pointZoom = 15, fallbackZoom = 12): MapFrame {
  if ('position' in target) return { center: target.position, zoom: target.zoom ?? pointZoom };
  if ('box' in target) {
    const [[west, south], [east, north]] = target.box;
    return { center: [(west + east) / 2, (south + north) / 2], zoom: fallbackZoom, bounds: target.box };
  }
  const { center, zoom, bearing, pitch, bounds } = target.view;
  const corners = bounds && bounds.length >= 2 ? ([[bounds[0][0], bounds[0][1]], [bounds[1][0], bounds[1][1]]] as const) : null;
  return { center: [center[0], center[1]], zoom, bearing: bearing ?? 0, pitch: pitch ?? 0, bounds: corners };
}
