import type { LngLat, LngLatBox } from './geo';
import { boxContains, haversineDistance } from './geo';
import { type MapCamera } from './map-controller';
import { visibleBounds } from './camera-fit';

/**
 * A place a panel lists, searches, saves or describes: what `ox-map-search`, `ox-map-place-list`,
 * `ox-map-place-card` and `ox-map-favourites` all take. `data` is yours: your own record, handed
 * back with every output and every template.
 */
export interface MapPlace<T = unknown> {
  readonly id: string;
  readonly position: LngLat;
  readonly title: string;
  /** The second line: a kind, a district, an opening state. */
  readonly subtitle?: string;
  /** An icon class (`pi pi-map-marker`). */
  readonly icon?: string;
  /** Any CSS colour or token (`var(--p-primary-color)`), for the icon's disc and the pin. */
  readonly color?: string;
  /** What kind of place: a group heading in a search, a chip in a filter. */
  readonly category?: string;
  readonly address?: string;
  /** Metres from where the user is looking from; when absent, panels that need it compute it from a point. */
  readonly distance?: number;
  /** Where the place opens as a page: panels draw a real link when it is set. */
  readonly href?: string;
  readonly data?: T;
}

/** Fills `{name}` placeholders of a text; an unknown one stays as it is. */
export function fillText(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * The texts of a panel from Optimus's translation, English where one is missing. `keys` maps a text's
 * name to its key, `spoken` names the ones that are read aloud only: those are under
 * `translation.aria`, the visible ones are top-level.
 */
export function readMapTexts<K extends string>(
  translation: unknown,
  keys: Readonly<Record<K, string>>,
  defaults: Readonly<Record<K, string>>,
  spoken: readonly NoInfer<K>[] = [],
): Readonly<Record<K, string>> {
  const top = (translation ?? {}) as Readonly<Record<string, unknown>>;
  const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
  const out = {} as Record<K, string>;
  for (const name of Object.keys(keys) as K[]) {
    const value = (spoken.includes(name) ? aria : top)[keys[name]];
    out[name] = typeof value === 'string' ? value : defaults[name];
  }
  return out;
}

/** The places whose position lies in `box` (edges included, the date line handled); all of them when `box` is `null`. */
export function placesInBox<T extends { readonly position: LngLat }>(places: readonly T[], box: LngLatBox | null): readonly T[] {
  if (!box) return places;
  const crosses = box[1][0] < box[0][0];
  return places.filter((place) =>
    crosses
      ? boxContains([[box[0][0], box[0][1]], [180, box[1][1]]], place.position) || boxContains([[-180, box[0][1]], [box[1][0], box[1][1]]], place.position)
      : boxContains(box, place.position),
  );
}

/** What a map of this camera and element shows, `[[west, south], [east, north]]`; `null` while either is missing. Ignores the bearing: the box is a little generous on a turned map. */
export function cameraBox(camera: MapCamera | null, element: HTMLElement | null): LngLatBox | null {
  if (!camera || !element) return null;
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 ? visibleBounds(camera.center, camera.zoom, { width, height }) : null;
}

/** The places with `distance` set from `from` (metres), those that have their own kept. */
export function withDistance<T extends MapPlace>(places: readonly T[], from: LngLat | null): readonly T[] {
  if (!from) return places;
  return places.map((place) => (place.distance === undefined ? { ...place, distance: haversineDistance(from, place.position) } : place));
}

/** The places in order: `distance` (nearest first, those without one last) or `name` (locale-aware). */
export function sortPlaces<T extends MapPlace>(places: readonly T[], by: 'distance' | 'name', locale?: string): readonly T[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  return [...places].sort((a, b) =>
    by === 'name'
      ? collator.compare(a.title, b.title) || a.id.localeCompare(b.id)
      : (a.distance ?? Infinity) - (b.distance ?? Infinity) || collator.compare(a.title, b.title) || a.id.localeCompare(b.id),
  );
}

/** A piece of a text, and whether it is what was searched for. */
export interface TextPart {
  readonly text: string;
  readonly match: boolean;
}

/**
 * `text` cut into the parts that match a search and those that do not: every word of `query`
 * is looked for without regard to case or accents, so a result can show the match in bold.
 */
export function highlightParts(text: string, query: string): readonly TextPart[] {
  const fold = (value: string): string => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length || !text) return [{ text, match: false }];
  // Folding keeps one character per character for the Latin letters; anything else is compared as it is.
  const folded = [...text].map((char) => fold(char) || char).join('');
  const marked = new Array<boolean>(text.length).fill(false);
  if (folded.length === text.length) {
    for (const word of words) {
      for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + word.length)) marked.fill(true, at, at + word.length);
    }
  }
  const parts: { text: string; match: boolean }[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const last = parts.at(-1);
    if (last && last.match === marked[index]) last.text += text[index];
    else parts.push({ text: text[index], match: marked[index] });
  }
  return parts;
}
