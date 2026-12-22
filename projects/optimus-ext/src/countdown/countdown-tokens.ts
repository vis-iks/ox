/**
 * Design tokens of `ox-countdown`, in the shape of an Optimus component's (`components.oxcountdown`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic and primitive tokens only, so one set fits every preset, light and dark.
 */
export const countdownTokens = {
  root: {
    gap: '0.25rem',
    padding: '0.5rem 0.75rem',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    color: '{text.color}',
  },
  label: { fontWeight: '600' },
  state: { color: '{text.muted.color}', fontSize: '0.75rem' },
  face: { fontSize: '1.5rem', fontWeight: '650' },
  running: { borderColor: '{primary.color}' },
  blink: { duration: '1s' },
  colorScheme: {
    light: {
      done: { borderColor: '{orange.500}', background: 'color-mix(in srgb, {orange.500} 8%, {content.background})', color: '{orange.700}' },
    },
    dark: {
      done: { borderColor: '{orange.400}', background: 'color-mix(in srgb, {orange.400} 10%, {content.background})', color: '{orange.300}' },
    },
  },
};
