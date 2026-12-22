import type { Feature, FeatureCollection } from 'geojson';
import { type LngLat, circleRing, destinationPoint, metresPerPixel } from 'optimus-ext/geo';

/** Whether the map keeps the position in the middle: `off`, `following`, or `paused` (the viewer dragged the map away; "Resume" goes back). */
export type FollowState = 'off' | 'following' | 'paused';

/** What changes the state: a press on the button, the viewer dragging the map, or a stop (the Stop button, a refusal). */
export type FollowEvent = 'press' | 'drag' | 'stop';

/** The next state: a press follows or, while following, stops; a drag only pauses what follows; a stop always ends it. */
export function nextFollowState(state: FollowState, event: FollowEvent): FollowState {
  if (event === 'stop') return 'off';
  if (event === 'drag') return state === 'following' ? 'paused' : state;
  return state === 'following' ? 'off' : 'following';
}

/** What is followed: where it is, how sure that is, and which way it faces or travels. */
export interface FollowFix {
  readonly position: LngLat;
  /** The radius of the circle it is somewhere in, metres; `null` when not known. */
  readonly accuracy: number | null;
  /** Degrees clockwise from north; `null` when not known (a device that stands still has none). */
  readonly heading: number | null;
}

/** The width of the beam in front of the dot, degrees. */
export const BEAM_SPREAD = 55;
/** How long the beam is on screen, CSS px. */
export const BEAM_PX = 30;

/** The beam in front of a dot: a wedge `spread` degrees wide and `length` metres long, as a closed ring. */
export function beamRing(position: LngLat, heading: number, length: number, spread = BEAM_SPREAD, steps = 8): LngLat[] {
  const ring: LngLat[] = [position];
  for (let i = 0; i <= steps; i += 1) ring.push(destinationPoint(position, heading - spread / 2 + (spread * i) / steps, length));
  ring.push(position);
  return ring;
}

/** The kinds of feature `followFeatures` makes: its layers filter on `kind`. */
export type FollowKind = 'accuracy' | 'beam' | 'dot';

/** What to draw for a fix: its accuracy circle, a beam when it has a heading, and the dot. Nothing for no fix. `zoom` sizes the beam to the screen. */
export function followFeatures(fix: FollowFix | null, options: { readonly zoom: number; readonly accuracy?: boolean; readonly beam?: boolean; readonly dot?: boolean }): FeatureCollection {
  const features: Feature[] = [];
  if (fix) {
    const shape = (kind: FollowKind, ring: LngLat[]): Feature => ({ type: 'Feature', properties: { kind }, geometry: { type: 'Polygon', coordinates: [ring.map((point) => [point[0], point[1]])] } });
    if ((options.accuracy ?? true) && fix.accuracy !== null && fix.accuracy > 0) features.push(shape('accuracy', circleRing(fix.position, fix.accuracy, 48)));
    if ((options.beam ?? true) && fix.heading !== null) features.push(shape('beam', beamRing(fix.position, fix.heading, metresPerPixel(options.zoom, fix.position[1]) * BEAM_PX)));
    if (options.dot ?? true) features.push({ type: 'Feature', properties: { kind: 'dot' satisfies FollowKind }, geometry: { type: 'Point', coordinates: [fix.position[0], fix.position[1]] } });
  }
  return { type: 'FeatureCollection', features };
}

/** Whether the map should turn to `target` degrees from `current`: only past `threshold`, by the short way round, so a jittery compass does not shake the map. */
export function shouldTurn(current: number, target: number, threshold = 8): boolean {
  const difference = Math.abs((((target - current) % 360) + 540) % 360 - 180);
  return difference > threshold;
}

/** The zoom rounded to half a level: what the beam's length is redrawn for, so it is not redrawn on every frame of a zoom. */
export function zoomBucket(zoom: number | null): number {
  return Math.round((zoom ?? 0) * 2) / 2;
}
