/** How full each part of the bar is, 0 to 1: `0.625` of four parts is two full ones, half a one and an empty one. */
export function statusParts(progress: number, parts: number): readonly number[] {
  const count = Math.max(1, Math.floor(parts));
  const filled = Math.min(1, Math.max(0, progress)) * count;
  return Array.from({ length: count }, (_, index) => Math.min(1, Math.max(0, filled - index)));
}
