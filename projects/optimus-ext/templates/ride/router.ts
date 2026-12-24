import { type LngLat, haversineDistance, initialBearing, nearestOnPath, pathLength } from 'optimus-ext/geo';
import { STREETS, type Street } from './streets';

export type Travel = 'car' | 'bike' | 'foot' | 'transit';
/** A part of a way: along one street, or a ride with one line. */
export interface Leg {
  readonly street: string;
  readonly path: readonly LngLat[];
  readonly metres: number;
  readonly seconds: number;
}
/** One way to get somewhere. */
export interface Way {
  readonly path: readonly LngLat[];
  readonly metres: number;
  readonly seconds: number;
  readonly legs: readonly Leg[];
  /** The street most of it goes along. */
  readonly via: string;
}
/** Something to do on the way: a turn, a stop to get out at. */
export interface Turn {
  readonly text: string;
  readonly icon: string;
  readonly metres: number;
  readonly seconds: number;
  readonly position: LngLat;
  /** The part of the way until the next one. */
  readonly path: readonly LngLat[];
}
export interface Wishes {
  /** Stay off the main roads. */
  readonly quiet?: boolean;
  /** Stay out of the tunnels. */
  readonly noTunnels?: boolean;
  /** How much longer everything takes by car: 1.4 in the rush hour. */
  readonly traffic?: number;
}

/** Km/h on a main road, a through road, a small street and a street without cars. */
const SPEEDS: Readonly<Record<Travel, readonly number[]>> = { car: [34, 24, 14, 3], bike: [14, 16, 15, 16], foot: [4.6, 4.8, 5, 5], transit: [20, 18, 7, 9] };
const TUNNEL = /tunnel/i;
const key = (at: LngLat): string => `${at[0].toFixed(5)} ${at[1].toFixed(5)}`;

interface Edge {
  readonly to: string;
  readonly path: readonly LngLat[];
  readonly street: Pick<Street, 'name' | 'kind'>;
  readonly metres: number;
}
const CROSSINGS = new Map<string, Edge[]>();
const link = (map: Map<string, Edge[]>, from: string, edge: Edge): void => void map.set(from, [...(map.get(from) ?? []), edge]);
for (const street of STREETS) {
  const [start, end] = [key(street.path[0]), key(street.path.at(-1)!)];
  link(CROSSINGS, start, { to: end, path: street.path, street, metres: street.metres });
  link(CROSSINGS, end, { to: start, path: [...street.path].reverse(), street, metres: street.metres });
}

/** The nearest point on a street, for something beside it. */
export function snapToStreet(at: LngLat, travel: Travel = 'foot'): { readonly street: Street; readonly point: LngLat; readonly segment: number } {
  let best = { street: STREETS[0], point: STREETS[0].path[0], segment: 0 };
  let nearest = Infinity;
  for (const street of STREETS) {
    if (travel === 'car' ? street.kind === 4 : TUNNEL.test(street.name)) continue;
    const hit = nearestOnPath(at, street.path);
    const away = hit ? haversineDistance(at, hit.point as LngLat) : Infinity;
    if (away < nearest) [nearest, best] = [away, { street, point: hit!.point as LngLat, segment: hit!.segment }];
  }
  return best;
}

/** The quickest way between two positions; `used` counts how often a street was taken already, so the next answer differs. */
function quickest(from: LngLat, to: LngLat, travel: Travel, wishes: Wishes, used: ReadonlyMap<string, number>): Way | null {
  const [a, b] = [snapToStreet(from, travel), snapToStreet(to, travel)];
  const speed = (kind: number): number => (SPEEDS[travel][kind - 1] / 3.6) / (travel === 'car' ? (wishes.traffic ?? 1) : 1);
  const extra = new Map<string, Edge[]>();
  const connect = (id: string, spot: typeof a, out: boolean): void => {
    const { street, point } = spot;
    const before: readonly LngLat[] = [...street.path.slice(0, spot.segment + 1), point];
    const after: readonly LngLat[] = [point, ...street.path.slice(spot.segment + 1)];
    for (const [path, end] of [[[...before].reverse(), street.path[0]], [after, street.path.at(-1)!]] as const) {
      if (out) link(extra, id, { to: key(end), path, street, metres: pathLength(path) });
      else link(extra, key(end), { to: id, path: [...path].reverse(), street, metres: pathLength(path) });
    }
  };
  connect('from', a, true);
  connect('to', b, false);
  if (a.street === b.street) link(extra, 'from', { to: 'to', path: [a.point, b.point], street: a.street, metres: haversineDistance(a.point, b.point) });

  const best = new Map<string, { readonly cost: number; readonly edge?: Edge; readonly back?: string }>([['from', { cost: 0 }]]);
  const open = new Set(['from']);
  while (open.size) {
    let here = '';
    for (const id of open) if (!here || best.get(id)!.cost < best.get(here)!.cost) here = id;
    open.delete(here);
    if (here === 'to') break;
    for (const edge of [...(CROSSINGS.get(here) ?? []), ...(extra.get(here) ?? [])]) {
      const { kind, name } = edge.street;
      if (travel !== 'car' && TUNNEL.test(name)) continue;
      const factor = (wishes.quiet && kind === 1 ? 5 : 1) * (wishes.noTunnels && TUNNEL.test(name) ? 50 : 1) * (1 + 0.6 * (used.get(name) ?? 0));
      const cost = best.get(here)!.cost + (edge.metres / speed(kind)) * factor + 4;
      if (cost < (best.get(edge.to)?.cost ?? Infinity)) {
        best.set(edge.to, { cost, edge, back: here });
        open.add(edge.to);
      }
    }
  }
  if (!best.has('to')) return null;
  const edges: Edge[] = [];
  for (let id = 'to'; best.get(id)?.edge; id = best.get(id)!.back!) edges.unshift(best.get(id)!.edge!);
  const legs: Leg[] = [];
  for (const { street, path, metres } of edges) {
    const seconds = metres / speed(street.kind) + 4;
    const last = legs.at(-1);
    if (last?.street === street.name) legs[legs.length - 1] = { street: street.name, path: [...last.path, ...path.slice(1)], metres: last.metres + metres, seconds: last.seconds + seconds };
    else if (metres > 1) legs.push({ street: street.name, path, metres, seconds });
  }
  if (!legs.length) return null;
  const path = smooth([from, ...legs.flatMap((leg) => leg.path), to].filter((at, index, all) => !index || key(at) !== key(all[index - 1])));
  return { path, legs, metres: pathLength(path), seconds: legs.reduce((sum, leg) => sum + leg.seconds, 0) + 20, via: legs.reduce((long, leg) => (leg.metres > long.metres ? leg : long)).street };
}

/** Without the few metres there and back that a simplified crossing can leave. */
function smooth(path: readonly LngLat[]): readonly LngLat[] {
  const kept: LngLat[] = [];
  for (const at of path) {
    while (kept.length > 1) {
      const [before, corner] = [kept.at(-2)!, kept.at(-1)!];
      const turn = Math.abs(((initialBearing(corner, at) - initialBearing(before, corner) + 540) % 360) - 180);
      if (turn < 110 || Math.min(haversineDistance(before, corner), haversineDistance(corner, at)) > 45) break;
      kept.pop();
    }
    kept.push(at);
  }
  return kept;
}

const joined = (ways: readonly Way[]): Way => ({
  path: ways.flatMap((way) => way.path),
  legs: ways.flatMap((way) => way.legs),
  metres: ways.reduce((sum, way) => sum + way.metres, 0),
  seconds: ways.reduce((sum, way) => sum + way.seconds, 0),
  via: ways.reduce((long, way) => (way.metres > long.metres ? way : long)).via,
});

/** Up to `most` ways past all the stops, the quickest first. Your route service takes this place. */
export function findWays(stops: readonly LngLat[], travel: Travel, wishes: Wishes = {}, most = 3): readonly Way[] {
  const used = new Map<string, number>();
  const found: Way[] = [];
  for (let turn = 0; turn < 4 && found.length < most; turn++) {
    const parts = stops.slice(1).map((to, index) => quickest(stops[index], to, travel, wishes, used));
    if (!parts.length || parts.some((part) => !part)) return found;
    const way = joined(parts as Way[]);
    for (const street of new Set(way.legs.map((leg) => leg.street))) used.set(street, (used.get(street) ?? 0) + 1);
    const known = found.some((own) => own.via === way.via || Math.abs(own.metres - way.metres) < 40);
    if (!known && (!found.length || way.seconds < found[0].seconds * 1.7)) found.push(way);
  }
  return found.sort((a, b) => a.seconds - b.seconds);
}

/** The way as a person says it: where to turn, and into which street. */
export function turnsOf(way: Way, goal: string): readonly Turn[] {
  const angle = (a: Leg, b: Leg): number => ((initialBearing(b.path[0], b.path[1]) - initialBearing(a.path.at(-2)!, a.path.at(-1)!) + 540) % 360) - 180;
  // A few metres of another street, straight on, is nothing to say.
  const legs = way.legs.reduce<Leg[]>((all, leg) => {
    const last = all.at(-1);
    if (!last || leg.metres > 70 || Math.abs(angle(last, leg)) > 35) return [...all, leg];
    return [...all.slice(0, -1), { ...last, path: [...last.path, ...leg.path.slice(1)], metres: last.metres + leg.metres, seconds: last.seconds + leg.seconds }];
  }, []);
  const steps = legs.map((leg, index) => {
    const before = legs[index - 1];
    const heading = initialBearing(leg.path[0], leg.path[1]);
    const turn = before ? angle(before, leg) : 0;
    const compass = ['north', 'east', 'south', 'west'][Math.round(heading / 90) % 4];
    const [text, icon] = !before
      ? [`Head ${compass} on ${leg.street}`, 'pi pi-arrow-up']
      : Math.abs(turn) < 35
        ? [`Go straight on to ${leg.street}`, 'pi pi-arrow-up']
        : Math.abs(turn) > 160
          ? [`Turn around on ${leg.street}`, 'pi pi-undo']
          : [`Turn ${turn < 0 ? 'left' : 'right'} into ${leg.street}`, turn < 0 ? 'pi pi-arrow-left' : 'pi pi-arrow-right'];
    return { text, icon, metres: leg.metres, seconds: leg.seconds, position: leg.path[0], path: leg.path };
  });
  return [...steps, { text: `You are at ${goal}`, icon: 'pi pi-map-marker', metres: 0, seconds: 0, position: way.path.at(-1)!, path: [] }];
}
