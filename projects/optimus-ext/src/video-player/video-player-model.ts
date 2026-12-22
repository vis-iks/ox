/** The speeds the player cycles through by default. */
export const VIDEO_PLAYER_SPEEDS: readonly number[] = [0.5, 1, 1.25, 1.5, 2];

/** The speed after `current` in `speeds`, round to the first (and the first when `current` is not in the list). */
export function nextSpeed(speeds: readonly number[], current: number): number {
  if (speeds.length === 0) return current;
  const at = speeds.indexOf(current);
  return speeds[(at + 1) % speeds.length];
}

/** What a key asks of the player. */
export type VideoKeyAction = 'toggle' | 'back' | 'forward' | 'back-short' | 'forward-short' | 'mute' | 'fullscreen' | 'captions';

/**
 * What a key asks, or `null` for a key that is not the player's: Space and K play or pause
 * (Space is left to a focused button), J and L go 10 s back and forward, M mutes, F goes full
 * screen, C turns captions on or off; the left and right arrows go 5 s, but only while playing
 * (while paused they belong to whatever is around the player).
 */
export function videoKeyAction(key: string, state: { readonly playing: boolean; readonly onButton: boolean }): VideoKeyAction | null {
  const lower = key.toLowerCase();
  if (lower === 'k' || (key === ' ' && !state.onButton)) return 'toggle';
  if (lower === 'j') return 'back';
  if (lower === 'l') return 'forward';
  if (lower === 'm') return 'mute';
  if (lower === 'f') return 'fullscreen';
  if (lower === 'c') return 'captions';
  if (key === 'ArrowLeft' && state.playing) return 'back-short';
  if (key === 'ArrowRight' && state.playing) return 'forward-short';
  return null;
}

/** The playhead of a simulated video after `seconds` of the wall clock at `speed`: where it is, and whether it reached the end. */
export function simulatedAdvance(time: number, seconds: number, speed: number, length: number): { readonly time: number; readonly ended: boolean } {
  const next = time + seconds * speed;
  return next >= length ? { time: length, ended: true } : { time: next, ended: false };
}
