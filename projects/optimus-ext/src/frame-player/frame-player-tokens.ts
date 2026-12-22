/**
 * Design tokens of `ox-frame-player` (`components.oxframeplayer` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const framePlayerTokens = {
  root: { gap: '0.5rem 0.75rem', narrowWidth: '26rem' },
  time: { minWidth: '4.5rem', fontSize: '0.9375rem' },
  relative: { color: '{text.muted.color}', fontSize: '0.75rem', futureColor: '{primary.color}' },
  tick: { color: '{content.border.color}', futureColor: '{primary.color}', nowColor: '{text.muted.color}', activeColor: '{primary.color}', futureOpacity: '45%' },
  scale: { color: '{text.muted.color}', fontSize: '0.6875rem' },
};
