/**
 * Design tokens of `ox-saved-views` (`components.oxsavedviews` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const savedViewsTokens = {
  panel: { gap: '0.5rem', width: '20rem' },
  title: { fontSize: '0.875rem' },
  list: { gap: '0.125rem', maxHeight: '16rem' },
  item: {
    gap: '0.5rem',
    padding: '0.375rem 0.5rem',
    borderRadius: '{border.radius.sm}',
    color: '{text.color}',
    hoverBackground: '{content.hover.background}',
    activeBackground: '{highlight.background}',
    activeColor: '{highlight.color}',
    focusRingColor: '{primary.color}',
  },
  muted: { color: '{text.muted.color}', fontSize: '0.75rem' },
  save: { gap: '0.25rem', paddingTop: '0.5rem', borderColor: '{content.border.color}' },
};
