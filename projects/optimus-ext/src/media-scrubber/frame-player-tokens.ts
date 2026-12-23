/**
 * Design tokens of `ox-frame-player` (`components.oxframeplayer` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const framePlayerTokens = {
  root: { gap: '0.5rem 0.75rem' },
  button: { size: '2rem', iconSize: '0.875rem' },
  play: { size: '2.5rem', iconSize: '1.25rem', color: '{text.color}' },
  loop: { activeBackground: '{highlight.background}', activeColor: '{highlight.color}' },
  time: { minWidth: '5.5rem', fontSize: '1rem', fontWeight: '600' },
  relative: { color: '{text.muted.color}', fontSize: '0.875rem', futureColor: '{text.muted.color}' },
  track: { size: '0.25rem', background: '{content.border.color}' },
  handle: { size: '0.875rem' },
  /* A notch is the ground showing through the track. */
  tick: { width: '2px', color: '{content.background}', nowColor: '{text.muted.color}', futureOpacity: '0.55' },
  scale: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
