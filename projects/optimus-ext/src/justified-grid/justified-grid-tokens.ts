/**
 * Design tokens of `ox-justified-grid`, in the shape of an Optimus component's
 * (`components.oxjustifiedgrid` of a preset; `withOptimusExt` from `optimus-ext/theme`
 * adds them). They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora
 * and Material alike.
 */
export const justifiedGridTokens = {
  tile: {
    borderRadius: '{border.radius.sm}',
    background: '{content.hover.background}',
    ringWidth: '3px',
    ringColor: '{primary.color}',
    veilHeight: '3rem',
    veilColor: 'color-mix(in srgb, {surface.950} 35%, transparent)',
    transitionDuration: '120ms',
  },
  picture: {
    selectedInset: '0.75rem',
  },
  check: {
    size: '1.375rem',
    offset: '0.375rem',
    borderWidth: '2px',
    borderColor: '{surface.0}',
    background: 'color-mix(in srgb, {surface.950} 25%, transparent)',
    color: 'transparent',
    iconSize: '0.6875rem',
    checkedBackground: '{primary.color}',
    checkedBorderColor: '{primary.color}',
    checkedColor: '{primary.contrast.color}',
    group: { borderColor: '{text.muted.color}' },
  },
  selected: { background: '{highlight.background}' },
  header: {
    gap: '0.5rem',
    paddingBottom: '0.5rem',
    color: '{text.color}',
    month: { fontSize: '1.125rem', fontWeight: '650' },
    day: { color: '{text.muted.color}', fontSize: '0.8125rem', fontWeight: '600' },
  },
  empty: { padding: '2rem 1rem', color: '{text.muted.color}' },
};
