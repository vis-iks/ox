/** What a key asks of the clip. */
export type AudioKeyAction = 'toggle' | 'back' | 'forward' | 'mute';

/**
 * What a key asks, or `null` for a key that is not the clip's: Space and K play or pause (Space is
 * left to a focused button), J and L go 10 s back and forward, M mutes.
 */
export function audioKeyAction(key: string, onButton: boolean): AudioKeyAction | null {
  const lower = key.toLowerCase();
  if (lower === 'k' || (key === ' ' && !onButton)) return 'toggle';
  if (lower === 'j') return 'back';
  if (lower === 'l') return 'forward';
  if (lower === 'm') return 'mute';
  return null;
}

/** Seconds as `m:ss`, or `h:mm:ss` from an hour on. */
export function formatClipTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
