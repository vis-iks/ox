/**
 * Design tokens of `ox-period-brush` (`components.oxperiodbrush` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only, so one set fits
 * Aura, Lara, Nora and Material alike.
 */
export const periodBrushTokens = {
  gap: '0.375rem',
  bars: { height: '3.5rem' },
  colorScheme: {
    light: {
      bars: { border: { color: '{content.border.color}' } },
      bar: {
        background: 'color-mix(in srgb, {text.muted.color} 45%, transparent)',
        inside: { background: '{primary.color}' },
      },
      note: { color: '{text.muted.color}' },
    },
    dark: {
      bars: { border: { color: '{content.border.color}' } },
      bar: {
        background: 'color-mix(in srgb, {text.muted.color} 45%, transparent)',
        inside: { background: '{primary.color}' },
      },
      note: { color: '{text.muted.color}' },
    },
  },
};
