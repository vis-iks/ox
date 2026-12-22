/**
 * Design tokens of `ox-depth-ladder` (`components.oxdepthladder` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). They point at semantic and primitive tokens only, so
 * one set fits Aura, Lara, Nora and Material alike.
 */
export const depthLadderTokens = {
  root: { minWidth: '14rem', fontSize: '0.8125rem' },
  header: { color: '{text.muted.color}', fontSize: '0.75rem' },
  cell: { paddingX: '0.5rem', paddingY: '0.125rem' },
  total: { color: '{text.muted.color}' },
  depth: { opacity: '14%' },
  row: { hoverBackground: '{content.hover.background}' },
  selected: { background: '{highlight.background}', color: '{primary.color}' },
  spread: { color: '{text.muted.color}', fontSize: '0.75rem', paddingX: '0.5rem', paddingY: '0.25rem', borderColor: '{content.border.color}' },
  note: { borderColor: '{content.border.color}' },
  empty: { color: '{text.muted.color}' },
  colorScheme: {
    light: {
      primary: { color: '{primary.color}' },
      secondary: { color: '{text.muted.color}' },
      success: { color: '{green.700}' },
      warn: { color: '{amber.700}' },
      danger: { color: '{red.700}' },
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
