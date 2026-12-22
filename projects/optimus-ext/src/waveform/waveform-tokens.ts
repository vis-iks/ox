/**
 * Design tokens of `ox-waveform`, in the shape of an Optimus component's (`components.oxwaveform`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic tokens only, which already differ per colour scheme, so one set fits Aura, Lara, Nora
 * and Material, light and dark.
 */
export const waveformTokens = {
  root: { height: '4rem', fontSize: '0.6875rem', borderRadius: '{content.border.radius}' },
  label: { height: '0.875rem', color: '{text.muted.color}' },
  bar: { color: '{text.color}', opacity: '0.28', played: { color: '{primary.color}' } },
  region: { background: '{highlight.background}', border: { color: '{primary.color}' } },
  marker: { color: '{text.muted.color}' },
  playhead: { color: '{text.color}', width: '2px', top: '0.75rem' },
  disabled: { opacity: '0.55' },
  focus: { ring: { width: '2px', style: 'solid', color: '{focus.ring.color}', offset: '2px' } },
};
