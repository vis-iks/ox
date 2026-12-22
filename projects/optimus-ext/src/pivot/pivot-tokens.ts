/**
 * Design tokens of `ox-pivot` (`components.oxpivot` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). They point at semantic tokens only, so one set fits
 * Aura, Lara, Nora and Material alike.
 */
export const pivotTokens = {
  root: { gap: '0.375rem' },
  wrap: { borderColor: '{content.border.color}', borderRadius: '{content.border.radius}', focusRing: { color: '{primary.color}' } },
  cell: { paddingX: '0.625rem', paddingY: '0.3rem', fontSize: '0.8125rem', borderColor: '{content.border.color}' },
  dense: { paddingX: '0.375rem', paddingY: '0.1875rem', fontSize: '0.75rem' },
  header: { background: '{content.background}', color: '{text.color}', cornerColor: '{text.muted.color}' },
  total: { background: '{content.hover.background}' },
  heat: { color: '{primary.color}' },
  selected: { color: '{primary.color}' },
  summary: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
