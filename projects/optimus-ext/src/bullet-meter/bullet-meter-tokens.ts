/**
 * Design tokens of `ox-bullet-meter`, in the shape of an Optimus component's (`components.oxbulletmeter`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material alike.
 */
export const bulletMeterTokens = {
  root: { height: '0.625rem', transitionDuration: '{transition.duration}' },
  track: { background: '{content.border.color}', borderRadius: '999px' },
  fill: { borderRadius: '999px' },
  mark: { width: '2px', overhang: '0.25rem', background: '{text.color}' },
  primary: { color: '{primary.color}' },
  secondary: { color: '{text.muted.color}' },
  success: { color: '{green.500}' },
  warn: { color: '{orange.400}' },
  danger: { color: '{red.500}' },
};
