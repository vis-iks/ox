/**
 * Design tokens of `ox-sparkline`, in the shape of an Optimus component's (`components.oxsparkline`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material alike.
 */
export const sparklineTokens = {
  root: { width: '6rem', height: '1.5rem' },
  line: { width: '1.5' },
  area: { opacity: '0.12' },
  marker: {
    size: '4.5',
    ring: { size: '7', color: '{content.background}' },
    min: { color: '{text.muted.color}' },
  },
  colorScheme: {
    light: {
      primary: { color: '{primary.color}' },
      secondary: { color: '{text.muted.color}' },
      success: { color: '{green.600}' },
      warn: { color: '{amber.600}' },
      danger: { color: '{red.600}' },
    },
    dark: {
      primary: { color: '{primary.color}' },
      secondary: { color: '{text.muted.color}' },
      success: { color: '{green.400}' },
      warn: { color: '{amber.400}' },
      danger: { color: '{red.400}' },
    },
  },
};
