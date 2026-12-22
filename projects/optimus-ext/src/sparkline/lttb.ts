/** A point of a numeric series: `[x, y]` (x is usually epoch milliseconds). */
export type XY = readonly [number, number];

/**
 * Largest-Triangle-Three-Buckets downsampling (Steinarsson, 2013): keeps `threshold` points that
 * preserve the series' visual shape — peaks and dips survive, unlike every-nth sampling. Returns
 * the input when it is already small enough. ECharts line series use its built-in `sampling:
 * 'lttb'`; this is for the SVG sparklines.
 */
export function lttb(points: readonly XY[], threshold: number): readonly XY[] {
  const n = points.length;
  if (threshold >= n || threshold < 3) return points;
  const sampled: XY[] = [points[0]];
  const bucket = (n - 2) / (threshold - 2);
  let a = 0;
  for (let i = 0; i < threshold - 2; i++) {
    const nextStart = Math.floor((i + 1) * bucket) + 1;
    const nextEnd = Math.min(n, Math.floor((i + 2) * bucket) + 1);
    let avgX = 0;
    let avgY = 0;
    for (let j = nextStart; j < nextEnd; j++) {
      avgX += points[j][0];
      avgY += points[j][1];
    }
    const count = Math.max(1, nextEnd - nextStart);
    avgX /= count;
    avgY /= count;

    const start = Math.floor(i * bucket) + 1;
    const end = Math.floor((i + 1) * bucket) + 1;
    const [ax, ay] = points[a];
    let best = start;
    let bestArea = -1;
    for (let j = start; j < end; j++) {
      const area = Math.abs((ax - avgX) * (points[j][1] - ay) - (ax - points[j][0]) * (avgY - ay));
      if (area > bestArea) {
        bestArea = area;
        best = j;
      }
    }
    sampled.push(points[best]);
    a = best;
  }
  sampled.push(points[n - 1]);
  return sampled;
}
