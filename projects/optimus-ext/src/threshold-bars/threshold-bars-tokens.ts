/**
 * Design tokens of `ox-threshold-bars` (`components.oxthresholdbars` in a preset), from semantic
 * and primitive tokens only, so one set fits every preset, light and dark. The fill turns
 * `warn` or `danger` past its thresholds, and an icon and a word say so as well.
 */
export const thresholdBarsTokens = {
  root: { gap: '0.25rem 0.625rem', fontSize: '0.8125rem' },
  label: { color: '{text.muted.color}' },
  track: { height: '0.5rem', borderRadius: '2px', background: '{content.hover.background}' },
  fill: { color: '{primary.color}' },
  tick: { color: '{text.muted.color}', dangerColor: '{text.color}' },
  value: { color: '{text.color}' },
  amount: { color: '{text.muted.color}', fontSize: '0.75rem' },
  level: { fontSize: '0.75rem' },
  trend: { width: '3.5rem', height: '1.25rem' },
  colorScheme: {
    light: {
      warn: { fillColor: '{amber.500}', color: '{amber.600}' },
      danger: { fillColor: '{red.500}', color: '{red.600}' },
    },
    dark: {
      warn: { fillColor: '{amber.500}', color: '{amber.400}' },
      danger: { fillColor: '{red.500}', color: '{red.400}' },
    },
  },
};
