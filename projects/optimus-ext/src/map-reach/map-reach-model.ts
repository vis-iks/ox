import type { LngLat, LngLatBox } from 'optimus-ext/geo';
import { boxOf } from 'optimus-ext/geo';
import type { Feature, FeatureCollection, Geometry } from 'geojson';

/** How one travels: any id your routing service knows. The three common ones have icons and words by default. */
export type ReachMode = 'foot' | 'bike' | 'car' | (string & {});

/** One travel mode to choose from. */
export interface ReachModeOption {
  readonly value: ReachMode;
  /** Already translated. */
  readonly label: string;
  /** Icon classes, `pi pi-car`. */
  readonly icon?: string;
}

/** What `onRequest` asks the caller to work out: the areas reachable from `origin`. */
export interface ReachRequest {
  readonly origin: LngLat;
  readonly mode: ReachMode;
  /** Smallest first, in `unit`. */
  readonly steps: readonly number[];
  readonly unit: ReachUnit;
  /** One string per distinct question, to tell answers apart. */
  readonly key: string;
}

/** Minutes of travel, or metres of distance. */
export type ReachUnit = 'minutes' | 'metres';

/** Near to far, as theme colours: green, through lime and yellow, to orange. */
export const REACH_COLORS: readonly string[] = ['var(--p-green-600)', 'var(--p-lime-400)', 'var(--p-yellow-300)', 'var(--p-orange-400)'];

/** The default travel modes. */
export const REACH_MODES: readonly { readonly value: ReachMode; readonly icon: string }[] = [
  { value: 'foot', icon: 'pi pi-user' },
  { value: 'bike', icon: 'pi pi-bolt' },
  { value: 'car', icon: 'pi pi-car' },
];

/** The steps one can choose from by default. */
export const REACH_STEP_OPTIONS: readonly number[] = [5, 10, 15, 20, 30];

/** The steps, smallest first and each once. */
export function sortedSteps(steps: readonly number[]): readonly number[] {
  return [...new Set(steps.filter((step) => Number.isFinite(step) && step > 0))].sort((a, b) => a - b);
}

/** The colour of each of `count` steps, nearest first: spread over `colors`, the farthest always the last. */
export function stepColors(count: number, colors: readonly string[] = REACH_COLORS): readonly string[] {
  if (count <= 0 || !colors.length) return [];
  if (count === 1) return [colors[colors.length - 1]];
  return Array.from({ length: count }, (_, index) => colors[Math.round((index * (colors.length - 1)) / (count - 1))]);
}

/** One entry of the legend. */
export interface ReachLegendItem {
  readonly step: number;
  readonly color: string;
  /** "10 min", "2.5 km": the step in words. */
  readonly label: string;
}

/** The legend: each step and its colour, nearest first. `minutes` makes the words of a step in minutes. */
export function reachLegend(steps: readonly number[], unit: ReachUnit, colors: readonly string[], minutes: (n: number) => string, distance: (metres: number) => string): readonly ReachLegendItem[] {
  const sorted = sortedSteps(steps);
  const paint = stepColors(sorted.length, colors);
  return sorted.map((step, index) => ({ step, color: paint[index], label: unit === 'minutes' ? minutes(step) : distance(step) }));
}

/** The question for an origin, a mode and some steps; `null` until there is an origin and a step. */
export function reachRequest(origin: LngLat | null, mode: ReachMode, steps: readonly number[], unit: ReachUnit): ReachRequest | null {
  const sorted = sortedSteps(steps);
  if (!origin || !sorted.length) return null;
  const rounded: LngLat = [Math.round(origin[0] * 1e5) / 1e5, Math.round(origin[1] * 1e5) / 1e5];
  return { origin: rounded, mode, steps: sorted, unit, key: `${rounded.join(',')}|${mode}|${sorted.join(',')}|${unit}` };
}

/** Nothing to draw. */
export const NO_AREAS: FeatureCollection = { type: 'FeatureCollection', features: [] };

/**
 * The areas as drawn: each feature gets the `color` of its step (a step the request did not name
 * gets the colour of the first step it fits in), and the largest come first, so the smaller lie on top.
 * `stepProperty` names the property that holds a feature's step.
 */
export function areaFeatures(areas: FeatureCollection | null | undefined, steps: readonly number[], colors: readonly string[], stepProperty = 'step'): FeatureCollection {
  if (!areas) return NO_AREAS;
  const known = areas.features.map((feature) => Number(feature.properties?.[stepProperty])).filter((step) => Number.isFinite(step));
  const sorted = sortedSteps(known.length ? known : steps);
  const paint = stepColors(sorted.length, colors);
  const features = areas.features
    .map((feature): Feature => {
      const step = Number(feature.properties?.[stepProperty]);
      const at = sorted.findIndex((one) => step <= one);
      return { type: 'Feature', geometry: feature.geometry, properties: { step, color: paint[at < 0 ? paint.length - 1 : at] } };
    })
    .sort((a, b) => Number(b.properties?.['step']) - Number(a.properties?.['step']));
  return { type: 'FeatureCollection', features };
}

/** The origin as a feature. */
export function originFeatures(origin: LngLat | null): FeatureCollection {
  return origin ? { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [origin[0], origin[1]] }, properties: {} }] } : NO_AREAS;
}

/** `[[west, south], [east, north]]` around everything the areas cover, `null` for none. */
export function areasBounds(areas: FeatureCollection | null | undefined): LngLatBox | null {
  const points: LngLat[] = [];
  const visit = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    if (typeof value[0] === 'number' && typeof value[1] === 'number') {
      points.push([value[0], value[1]]);
      return;
    }
    for (const item of value) visit(item);
  };
  for (const feature of areas?.features ?? []) visit((feature.geometry as Geometry & { coordinates?: unknown }).coordinates);
  return boxOf(points);
}
