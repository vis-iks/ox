/**
 * Design tokens of `ox-pivot` (`components.oxpivot` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). They point at semantic tokens only, so one set fits
 * Aura, Lara, Nora and Material alike.
 */
export const pivotTokens = {
  background: '{content.background}',
  color: '{content.color}',
  borderColor: '{content.border.color}',
  transitionDuration: '{transition.duration}',
  focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' },
  cell: { padding: '0.75rem 1rem' },
  header: { fontWeight: '600' },
  rowHeader: { fontWeight: '500' },
  total: { fontWeight: '600' },
  tile: {
    gap: '0.125rem',
    padding: '0.625rem 0.875rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    selectedBorderColor: '{primary.color}',
  },
  dense: { padding: '0.375rem 0.5rem', tilePadding: '0.25rem 0.375rem', fontSize: '0.875rem' },
  heat: { color: '{primary.color}' },
  summary: { color: '{text.muted.color}', fontSize: '0.875rem', padding: '0.75rem 1rem' },
};
