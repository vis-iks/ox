import { lttb, type XY } from './lttb';

/** The sparkline's drawing box: 100 wide, 24 high; the SVG stretches it to its element. */
export const SPARK_WIDTH = 100;
export const SPARK_HEIGHT = 24;
const PAD = 3;

export type SparkKind = 'line' | 'area' | 'bar';

export interface SparkPoint {
  readonly x: number;
  readonly y: number;
  readonly value: number;
  readonly index: number;
}

export interface SparkGeometry {
  /** Path of the line (gaps where values are `null`). */
  readonly line: string;
  /** Closed path under the line, for `area`. */
  readonly area: string;
  readonly bars: readonly { readonly x: number; readonly y: number; readonly width: number; readonly height: number }[];
  readonly min: SparkPoint | null;
  readonly max: SparkPoint | null;
  readonly last: SparkPoint | null;
}

const EMPTY: SparkGeometry = { line: '', area: '', bars: [], min: null, max: null, last: null };

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * Paths for a sparkline of `values` (in order, evenly spaced), downsampled with LTTB to at most
 * `maxPoints` so a long series stays a light path. `domain` fixes the y range (e.g. `[0, 100]`
 * for a percentage); otherwise it fits the data, with bars always from zero.
 */
export function sparkGeometry(
  values: readonly (number | null)[],
  kind: SparkKind = 'line',
  options: { readonly maxPoints?: number; readonly domain?: readonly [number, number] } = {},
): SparkGeometry {
  const present = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null && Number.isFinite(p[1]));
  if (present.length === 0) return EMPTY;
  const numbers = present.map(([, v]) => v);
  let lo = options.domain?.[0] ?? Math.min(...numbers);
  let hi = options.domain?.[1] ?? Math.max(...numbers);
  if (kind === 'bar' && !options.domain) lo = Math.min(0, lo);
  if (hi === lo) {
    hi += 1;
    lo -= kind === 'bar' ? 0 : 1;
  }
  const n = values.length;
  const xOf = (i: number): number => (n === 1 ? SPARK_WIDTH / 2 : PAD + (i / (n - 1)) * (SPARK_WIDTH - 2 * PAD));
  const yOf = (v: number): number => SPARK_HEIGHT - PAD - ((v - lo) / (hi - lo)) * (SPARK_HEIGHT - 2 * PAD);
  const point = ([i, v]: readonly [number, number]): SparkPoint => ({ x: round(xOf(i)), y: round(yOf(v)), value: v, index: i });

  const minEntry = present.reduce((a, b) => (b[1] < a[1] ? b : a));
  const maxEntry = present.reduce((a, b) => (b[1] > a[1] ? b : a));
  const lastEntry = present[present.length - 1];
  const markers = { min: point(minEntry), max: point(maxEntry), last: point(lastEntry) };

  if (kind === 'bar') {
    const slot = (SPARK_WIDTH - 2 * PAD) / n;
    const width = Math.max(0.5, slot * 0.7);
    const base = yOf(Math.max(lo, Math.min(hi, 0)));
    const bars = present.map(([i, v]) => {
      const y = yOf(v);
      return { x: round(PAD + i * slot + (slot - width) / 2), y: round(Math.min(y, base)), width: round(width), height: round(Math.max(0.5, Math.abs(base - y))) };
    });
    return { line: '', area: '', bars, ...markers };
  }

  // Downsample each unbroken run, then join the runs with gaps.
  const runs: XY[][] = [];
  let run: XY[] = [];
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      if (run.length) runs.push(run);
      run = [];
    } else run.push([i, v]);
  });
  if (run.length) runs.push(run);
  const budget = options.maxPoints ?? 120;
  const sampled = runs.map((r) => lttb(r, Math.max(3, Math.round((budget * r.length) / present.length))));

  const line = sampled
    .map((r) => r.map(([i, v], k) => `${k === 0 ? 'M' : 'L'}${round(xOf(i))},${round(yOf(v))}`).join(''))
    .join('');
  const floor = SPARK_HEIGHT - PAD;
  const area = sampled
    .map((r) => {
      const first = round(xOf(r[0][0]));
      const last = round(xOf(r[r.length - 1][0]));
      return `M${first},${floor}${r.map(([i, v]) => `L${round(xOf(i))},${round(yOf(v))}`).join('')}L${last},${floor}Z`;
    })
    .join('');
  return { line, area, bars: [], ...markers };
}
