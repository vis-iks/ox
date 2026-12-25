import { type LngLat, haversineDistance, intermediatePoint, nearestOnPath, pathLength } from 'optimus-ext/geo';
import type { Means, Place, Way } from './model';
import { ROADS, STREETS } from './streets';

/** Kilometres an hour, and what it takes to get going: waiting at the stop, finding a place to park. */
const PACE: Readonly<Record<Means, { readonly speed: number; readonly extra: number }>> = { walk: { speed: 4.6, extra: 0 }, bike: { speed: 13, extra: 2 }, transit: { speed: 21, extra: 7 }, car: { speed: 19, extra: 5 } };
/** A street is never as straight as a line on the map. */
const DETOUR = 1.3;

/** Reads a line in the format most route services answer with. */
export function decodeLine(text: string): readonly LngLat[] {
  const path: LngLat[] = [];
  let [at, lat, lng] = [0, 0, 0];
  const next = (): number => {
    let [value, shift, own] = [0, 0, 0];
    do {
      own = text.charCodeAt(at++) - 63;
      value |= (own & 31) << shift;
      shift += 5;
    } while (own >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (at < text.length) {
    lat += next();
    lng += next();
    path.push([lng / 1e5, lat / 1e5]);
  }
  return path;
}

interface Line {
  readonly from: string;
  readonly to: string;
  readonly path: readonly LngLat[];
  readonly metres: number;
  readonly minutes: number;
}
interface Net {
  readonly lines: readonly Line[];
  readonly ends: ReadonlyMap<string, readonly Line[]>;
}
const turned = (line: Line): Line => ({ ...line, from: line.to, to: line.from, path: [...line.path].reverse() });
const key = (at: LngLat): string => `${at[0].toFixed(5)},${at[1].toFixed(5)}`;
const nets = new Map<string, Net>();
function netOf(lines: readonly Line[]): Net {
  const ends = new Map<string, Line[]>();
  for (const line of lines) for (const own of [line, turned(line)]) ends.set(own.from, [...(ends.get(own.from) ?? []), own]);
  return { lines, ends };
}
function streets(city: string): Net {
  if (!nets.has(city)) nets.set(city, netOf(STREETS[city].split(' ').map(decodeLine).map((path) => ({ from: key(path[0]), to: key(path.at(-1)!), path, metres: pathLength(path), minutes: 0 }))));
  return nets.get(city)!;
}

/** The cheapest chain of lines from one end to another. */
function chain(net: Net, from: string, to: string, extra: readonly Line[], cost: (line: Line) => number): readonly Line[] | null {
  const best = new Map<string, number>([[from, 0]]);
  const came = new Map<string, Line>();
  const open = new Set([from]);
  while (open.size) {
    const here = [...open].reduce((a, b) => (best.get(a)! <= best.get(b)! ? a : b));
    if (here === to) break;
    open.delete(here);
    for (const line of [...(net.ends.get(here) ?? []), ...extra.filter((own) => own.from === here)]) {
      const total = best.get(here)! + cost(line);
      if (total < (best.get(line.to) ?? Infinity)) {
        best.set(line.to, total);
        came.set(line.to, line);
        open.add(line.to);
      }
    }
  }
  if (!came.has(to)) return null;
  const found: Line[] = [];
  for (let at = to; at !== from; at = found[0].from) found.unshift(came.get(at)!);
  return found;
}

/** Where to step onto the streets: the nearest point of the nearest line. */
function onto(net: Net, at: LngLat): { readonly line: Line; readonly point: LngLat; readonly segment: number; readonly away: number } | null {
  let found: ReturnType<typeof onto> = null;
  for (const line of net.lines) {
    const hit = nearestOnPath(at, line.path);
    const away = hit ? haversineDistance(at, hit.point as LngLat) : Infinity;
    if (hit && away < (found?.away ?? 900)) found = { line, point: hit.point as LngLat, segment: hit.segment, away };
  }
  return found;
}

/** A way along the streets of a city, or nothing when one of both is not in it. */
function along(city: string, from: LngLat, to: LngLat): readonly LngLat[] | null {
  const net = streets(city);
  const [a, b] = [onto(net, from), onto(net, to)];
  if (!a || !b) return null;
  if (a.line === b.line) {
    const [first, last] = a.segment < b.segment ? [a, b] : [b, a];
    const part = [first.point, ...a.line.path.slice(first.segment + 1, last.segment + 1), last.point];
    return [from, ...(first === a ? part : part.reverse()), to];
  }
  const piece = (start: string, end: string, path: readonly LngLat[]): Line => ({ from: start, to: end, path, metres: pathLength(path), minutes: 0 });
  const steps = [
    piece('from', a.line.from, [a.point, ...a.line.path.slice(0, a.segment + 1).reverse()]), piece('from', a.line.to, [a.point, ...a.line.path.slice(a.segment + 1)]),
    piece(b.line.from, 'to', [...b.line.path.slice(0, b.segment + 1), b.point]), piece(b.line.to, 'to', [...b.line.path.slice(b.segment + 1).reverse(), b.point]),
  ];
  const found = chain(net, 'from', 'to', steps, (line) => line.metres);
  return found ? [from, ...found.flatMap(({ path }) => path), to] : null;
}

const roads = netOf(ROADS.map(([from, to, metres, minutes, line]) => ({ from, to, metres, minutes, path: decodeLine(line) })));
/** Where each road begins and ends. */
const junctions = new Map(roads.lines.flatMap(({ from, to, path }) => [[from, path[0]], [to, path.at(-1)!]] as const));
const junction = (at: LngLat): string | null => {
  const [id, away] = [...junctions].reduce<readonly [string, number]>((best, [own, there]) => { const metres = haversineDistance(at, there); return metres < best[1] ? [own, metres] : best; }, ['', 2500]);
  return away < 2500 ? id : null;
};
function drive(from: LngLat, to: LngLat): Omit<Way, 'means'> | null {
  const [a, b] = [junction(from), junction(to)];
  const found = a && b && a !== b ? chain(roads, a, b, [], (line) => line.minutes) : null;
  return found ? { path: [from, ...found.flatMap(({ path }) => path), to], metres: found.reduce((all, { metres }) => all + metres, 0), minutes: found.reduce((all, { minutes }) => all + minutes, 0) + 2 } : null;
}

/** A line with a bend, for what goes through the air or underground. */
export function arc(from: LngLat, to: LngLat, bend = 0.12): readonly LngLat[] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  return Array.from({ length: 25 }, (_, step) => {
    const at = step / 24;
    const lift = Math.sin(at * Math.PI) * bend;
    return [from[0] + dx * at - dy * lift, from[1] + dy * at + dx * lift] as LngLat;
  });
}
/** The shortest line over the globe, for a flight. It does not break where the map ends. */
export function flight(from: LngLat, to: LngLat): readonly LngLat[] {
  const path: LngLat[] = [];
  for (let step = 0; step <= 48; step++) {
    const [lng, lat] = intermediatePoint(from, to, step / 48);
    const before = path.at(-1)?.[0] ?? lng;
    path.push([lng + Math.round((before - lng) / 360) * 360, lat]);
  }
  return path;
}

const known = new Map<string, Way>();
/** How to get from one position to another. Put your route service here; it only has to answer the same. */
export function wayBetween(from: LngLat, to: LngLat, means: Means): Way {
  const id = `${key(from)} ${key(to)} ${means}`;
  const own = known.get(id);
  if (own) return own;
  const made = find(from, to, means);
  known.set(id, made);
  return made;
}
function find(from: LngLat, to: LngLat, means: Means): Way {
  const straight = haversineDistance(from, to);
  const { speed, extra } = PACE[means];
  if (straight < 30) return { means, path: [from, to], metres: 0, minutes: 0 };
  const driven = means === 'car' && straight > 2500 ? drive(from, to) : null;
  if (driven) return { means, ...driven };
  if (straight < 14_000) {
    for (const city of Object.keys(STREETS)) {
      const path = along(city, from, to);
      const metres = path ? pathLength(path) : 0;
      // The streets of the example do not go everywhere. A long way round means that one is missing.
      if (path && metres < straight * 1.9 + 300) return { means, path, metres, minutes: Math.max(1, Math.round((metres / 1000 / speed) * 60 + extra)) };
    }
  }
  const metres = straight * DETOUR;
  // Between two cities everything goes faster.
  const pace = straight > 14_000 && means !== 'walk' ? (means === 'bike' ? 16 : 62) : speed;
  return { means, path: arc(from, to, 0.08), metres, minutes: Math.max(1, Math.round((metres / 1000 / pace) * 60 + extra)) };
}

/** How people go when nobody chose: on foot when it is near. */
export function meansFor(from: LngLat, to: LngLat, trip: 'transit' | 'car'): Means {
  return haversineDistance(from, to) < (trip === 'car' ? 900 : 1300) ? 'walk' : trip;
}
/** How far apart two places are, as a bird flies. */
export const apart = (a: Pick<Place, 'at'>, b: Pick<Place, 'at'>): number => haversineDistance(a.at, b.at);
