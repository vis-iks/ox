/**
 * Design tokens of `ox-match-pairs` (`components.oxmatchpairs` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). They point at semantic and primitive tokens only, so one
 * set fits Aura, Lara, Nora and Material alike.
 */
export const matchPairsTokens = {
  root: { gap: '1rem', columnGap: '0.625rem' },
  item: {
    minHeight: '3rem',
    padding: '0.375rem 0.875rem',
    gap: '0.5rem',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    background: '{content.background}',
    hoverBackground: '{content.hover.background}',
    color: '{text.color}',
    fontSize: '1rem',
  },
  key: { color: '{text.muted.color}', fontSize: '0.75rem' },
  selected: { borderColor: '{primary.color}', background: '{highlight.background}', color: '{highlight.color}' },
  matched: { opacity: '0.6', color: '{text.muted.color}' },
  colorScheme: {
    light: {
      success: { borderColor: '{green.500}', background: '{green.50}' },
      danger: { borderColor: '{red.500}', background: '{red.50}' },
    },
    dark: {
      success: { borderColor: '{green.400}', background: 'color-mix(in srgb, {green.400}, transparent 88%)' },
      danger: { borderColor: '{red.400}', background: 'color-mix(in srgb, {red.400}, transparent 88%)' },
    },
  },
};
