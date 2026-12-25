/** Numbers that look measured, and are the same every time you ask: each is worked out from the moment itself. */
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Two whole numbers to one between 0 and 1. */
export function dice(seed: number, at: number): number {
  let hash = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(at | 0, 0xc2b2ae35) ^ Math.imul(Math.floor(at / 4294967296) + 1, 0x27d4eb2f);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967296;
}
/** A word to a seed. */
export function seedOf(text: string): number {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  return hash >>> 0;
}
const smooth = (part: number): number => part * part * (3 - 2 * part);

/** A line that wanders between -1 and 1 and turns about once in `period`. */
function wander(seed: number, at: number, period: number): number {
  const place = at / period;
  const before = Math.floor(place);
  const start = dice(seed, before);
  return 2 * (start + (dice(seed, before + 1) - start) * smooth(place - before)) - 1;
}

const WAVES: readonly (readonly [period: number, share: number])[] = [[5 * HOUR, 0.3], [49 * MINUTE, 0.26], [11 * MINUTE, 0.2], [2.3 * MINUTE, 0.14], [27 * SECOND, 0.1]];

/**
 * Slow, quick and very quick turns together, between about -1 and 1. Seen from further away the quick ones
 * even out, as they do in an average: the same day has the same shape at every zoom.
 */
export function rough(seed: number, at: number, step = 0): number {
  let sum = 0;
  WAVES.forEach(([period, share], wave) => {
    const seen = step ? Math.min(1, period / (2 * step)) : 1;
    if (seen > 0.04) sum += share * seen * wander(seed + wave * 7919, at, period);
  });
  return sum;
}

/** 0 before `from`, 1 after `to`, and a soft way up between them. */
export const rise = (at: number, from: number, to: number): number => (at <= from ? 0 : at >= to ? 1 : smooth((at - from) / (to - from)));
/** Up to 1 and down again. */
export const hump = (at: number, from: number, to: number, up: number, down = up): number => rise(at, from, from + up) * (1 - rise(at, to, to + down));
export const clamp = (value: number, least: number, most: number): number => Math.min(most, Math.max(least, value));
