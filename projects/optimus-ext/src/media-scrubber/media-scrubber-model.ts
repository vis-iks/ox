/** What a key may move: the span of the value and how far each key goes. */
export interface ScrubberSteps {
  readonly min: number;
  readonly max: number;
  /** An arrow key. */
  readonly step: number;
  /** An arrow key with Shift; `step` when absent. */
  readonly largeStep?: number;
  /** Page Up and Page Down; ten steps when absent. */
  readonly pageStep?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Where `value` sits between `min` and `max`, from 0 to 1 (0 when there is no span). */
export function scrubberFraction(value: number, min: number, max: number): number {
  return max > min ? clamp((value - min) / (max - min), 0, 1) : 0;
}

/** The value at `fraction` (0 to 1) of the span, rounded to a multiple of `round` when that is above 0. */
export function scrubberValue(fraction: number, min: number, max: number, round = 0): number {
  const raw = min + clamp(fraction, 0, 1) * (max - min);
  return round > 0 ? clamp(Math.round(raw / round) * round, min, max) : raw;
}

/**
 * Where a key moves the value to, or `null` for a key that is not a scrub key: arrows one `step`
 * (`largeStep` with Shift), Page Up and Down a `pageStep`, Home and End the ends of the span.
 * Never outside `[min, max]`.
 */
export function scrubberKey(key: string, value: number, steps: ScrubberSteps, shift = false): number | null {
  const small = shift ? (steps.largeStep ?? steps.step) : steps.step;
  const page = steps.pageStep ?? steps.step * 10;
  const moves: Record<string, number> = {
    ArrowRight: value + small,
    ArrowUp: value + small,
    ArrowLeft: value - small,
    ArrowDown: value - small,
    PageUp: value + page,
    PageDown: value - page,
    Home: steps.min,
    End: steps.max,
  };
  return key in moves ? clamp(moves[key], steps.min, steps.max) : null;
}
