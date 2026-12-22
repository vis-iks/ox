import type { LngLat } from './geo';

/** What `parseCoordinates` read, or why it could not. */
export type CoordinateParse =
  | {
      readonly ok: true;
      readonly position: LngLat;
      /** Degrees in decimals, or degrees with minutes and seconds. */
      readonly format: 'decimal' | 'dms';
      /** The order was not in the text (no N/S/E/W, both numbers could be either): read as the default order. */
      readonly assumed: boolean;
    }
  | { readonly ok: false; readonly reason: CoordinateProblem };

/**
 * Why text is not a position: `empty`, `format` (not two readable numbers), `axes` (two latitudes or
 * two longitudes), `minutes` (60 or more minutes or seconds), `latitude` or `longitude` out of range.
 */
export type CoordinateProblem = 'empty' | 'format' | 'axes' | 'minutes' | 'latitude' | 'longitude';

/** Which of the two comes first when the text does not say. */
export type CoordinateOrder = 'lat-lon' | 'lon-lat';

interface Component {
  /** Signed, in degrees. */
  readonly value: number;
  readonly axis: 'lat' | 'lng' | null;
  readonly dms: boolean;
}

const NUMBER = String.raw`\d+(?:\.\d+)?`;
const COMPONENT = new RegExp(String.raw`^([+-])?\s*(${NUMBER})\s*°?\s*(?:(${NUMBER})\s*'?\s*(?:(${NUMBER})\s*"?)?)?$`);
const HEMISPHERE = /(?<![A-Za-z])[NSEW](?![A-Za-z])/gi;
const DEGREES_AT = /[-+]?\s*\d+(?:[.,]\d+)?\s*°/g;

/** One style of marks: `º ˚` are degrees, `′ ’ ‘` minutes, `″ ”` and two ticks seconds. */
function normalise(text: string): string {
  return text
    .replace(/[º˚]/g, '°')
    .replace(/(?:″|”|“|''|’’|′′)/g, '"')
    .replace(/[′’‘]/g, "'")
    .replace(/\b(?:lat(?:itude)?|lon(?:gitude)?|lng)\b\s*[:=]?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The text cut into the two coordinates, or `null` when it does not come in two. */
function split(text: string): [string, string] | null {
  const letters = [...text.matchAll(HEMISPHERE)];
  if (letters.length === 2) {
    // `N 52° E 4°` puts the letter first, `52° N 4° E` last.
    const cut = letters[0].index === 0 ? letters[1].index : letters[0].index + 1;
    return [text.slice(0, cut), text.slice(cut)];
  }
  if (letters.length) return null;
  if (text.includes(';')) return splitAt(text, text.indexOf(';'), 1);
  const commas = [...text.matchAll(/,/g)].map((m) => m.index);
  // `52.37, 4.89`; or `52,37, 4,89` with decimal commas: the middle one separates.
  if (commas.length === 1) return splitAt(text, commas[0], 1);
  if (commas.length === 3) return splitAt(text, commas[1], 1);
  const degrees = [...text.matchAll(DEGREES_AT)];
  if (degrees.length === 2) return splitAt(text, degrees[1].index, 0);
  if (text.includes('/') && text.split('/').length === 2) return splitAt(text, text.indexOf('/'), 1);
  const tokens = text.split(' ');
  if (tokens.length === 2 || tokens.length === 4 || tokens.length === 6) {
    const half = tokens.length / 2;
    return [tokens.slice(0, half).join(' '), tokens.slice(half).join(' ')];
  }
  return null;
}

function splitAt(text: string, at: number, skip: number): [string, string] | null {
  return [text.slice(0, at), text.slice(at + skip)];
}

function component(part: string): Component | 'minutes' | null {
  let rest = part.replace(/^[\s,;/]+|[\s,;/]+$/g, '');
  let axis: Component['axis'] = null;
  let negative = false;
  const marked = rest.match(/^([NSEW])\s*|\s*([NSEW])$/i);
  if (marked) {
    const letter = (marked[1] ?? marked[2]).toUpperCase();
    axis = letter === 'N' || letter === 'S' ? 'lat' : 'lng';
    negative = letter === 'S' || letter === 'W';
    rest = rest.replace(marked[0], '').trim();
  }
  rest = rest.replace(/(?<=\d),(?=\d)/g, '.');
  const match = COMPONENT.exec(rest);
  if (!match) return null;
  const [, sign, degrees, minutes, seconds] = match;
  if (axis && sign === '-') return null;
  if ((minutes !== undefined && Number(minutes) >= 60) || (seconds !== undefined && Number(seconds) >= 60)) return 'minutes';
  const size = Number(degrees) + Number(minutes ?? 0) / 60 + Number(seconds ?? 0) / 3600;
  const dms = minutes !== undefined || /°/.test(rest);
  return { value: negative || sign === '-' ? -size : size, axis, dms };
}

/**
 * Reads a position typed or pasted by a person: decimal degrees (`52.37, 4.89`, `52,37 4,89`),
 * degrees with minutes and seconds (`52°22′23″ N 4°53′32″ E`), either with letters (`N 52.37 E 4.89`)
 * or signs (`-33.86 151.21`), separated by a comma, a semicolon, a slash or a space. The letters
 * decide which is which; without them a number beyond ±90 is the longitude, and two that could be
 * either are read in `order` (latitude first by default), which the result says (`assumed`).
 * Pure; a point beyond the poles or the date line is a problem, not wrapped.
 */
export function parseCoordinates(input: string, order: CoordinateOrder = 'lat-lon'): CoordinateParse {
  const text = normalise(input);
  if (!text) return { ok: false, reason: 'empty' };
  const parts = split(text);
  if (!parts) return { ok: false, reason: 'format' };
  const first = component(parts[0]);
  const second = component(parts[1]);
  if (first === 'minutes' || second === 'minutes') return { ok: false, reason: 'minutes' };
  if (!first || !second) return { ok: false, reason: 'format' };
  let lat: number;
  let lng: number;
  let assumed = false;
  if (first.axis || second.axis) {
    if (first.axis && first.axis === second.axis) return { ok: false, reason: 'axes' };
    // One letter in a pair is enough to know the other.
    const firstIsLat = first.axis ? first.axis === 'lat' : second.axis === 'lng';
    [lat, lng] = firstIsLat ? [first.value, second.value] : [second.value, first.value];
  } else if (Math.abs(first.value) > 90 && Math.abs(second.value) <= 90) {
    [lat, lng] = [second.value, first.value];
  } else if (Math.abs(second.value) > 90 && Math.abs(first.value) <= 90) {
    [lat, lng] = [first.value, second.value];
  } else {
    assumed = Math.abs(first.value) <= 90 && Math.abs(second.value) <= 90;
    [lat, lng] = order === 'lat-lon' ? [first.value, second.value] : [second.value, first.value];
  }
  if (Math.abs(lat) > 90) return { ok: false, reason: 'latitude' };
  if (Math.abs(lng) > 180) return { ok: false, reason: 'longitude' };
  return { ok: true, position: [lng, lat], format: first.dms || second.dms ? 'dms' : 'decimal', assumed };
}
