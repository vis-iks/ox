/**
 * Design tokens of `ox-progress-ring`, in the shape of an Optimus component's (`components.oxprogressring`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material alike.
 * `stroke` is in the ring's 40 x 40 view box; the thinner strokes keep the bigger rings light.
 */
export const progressRingTokens = {
  small: { size: '1.5rem', stroke: '5' },
  normal: { size: '2.5rem', stroke: '4', fontSize: '0.6875rem' },
  large: { size: '4rem', stroke: '3.5', fontSize: '0.9375rem' },
  xlarge: { size: '6rem', stroke: '3', fontSize: '1.375rem' },
  track: { color: '{content.border.color}' },
  text: { color: '{text.color}', mutedColor: '{text.muted.color}' },
  transition: { duration: '0.4s' },
  primary: { color: '{primary.color}' },
  secondary: { color: '{text.muted.color}' },
  success: { color: '{green.500}' },
  warn: { color: '{orange.500}' },
  danger: { color: '{red.500}' },
};
