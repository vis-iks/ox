/**
 * Design tokens of `ox-crowding` (`components.oxcrowding` of a preset). Semantic and primitive tokens only,
 * so one set fits Aura, Lara, Nora and Material alike. Only the fullest level has a colour that warns.
 */
export const crowdingTokens = {
  root: { gap: '0.375rem', color: '{text.muted.color}', fontSize: '0.875rem' },
  /** The figures that are not filled in: faint on any ground, that of a row under the pointer too. */
  figure: { size: '0.875rem', color: 'color-mix(in srgb, {text.muted.color}, transparent 70%)' },
  quiet: { color: '{text.muted.color}' },
  busy: { color: '{text.muted.color}' },
  colorScheme: {
    light: { full: { color: '{orange.600}' } },
    dark: { full: { color: '{orange.400}' } },
  },
};
