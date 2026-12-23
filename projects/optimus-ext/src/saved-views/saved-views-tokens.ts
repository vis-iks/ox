/**
 * Design tokens of `ox-saved-views` (`components.oxsavedviews` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const savedViewsTokens = {
  transitionDuration: '{transition.duration}',
  trigger: { fontWeight: '500' },
  panel: { width: '20rem' },
  list: { gap: '{list.gap}', maxHeight: '16rem' },
  item: {
    gap: '0.5rem',
    padding: '{list.option.padding}',
    borderRadius: '{list.option.border.radius}',
    color: '{list.option.color}',
    hoverBackground: '{list.option.focus.background}',
    hoverColor: '{list.option.focus.color}',
    activeBackground: '{list.option.selected.background}',
    activeColor: '{list.option.selected.color}',
    activeHoverBackground: '{list.option.selected.focus.background}',
    activeHoverColor: '{list.option.selected.focus.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', shadow: '{focus.ring.shadow}' },
  },
  action: { size: '2rem' },
  muted: { color: '{text.muted.color}', fontSize: '0.875rem' },
  save: { gap: '0.375rem', marginTop: '0.75rem', borderColor: '{content.border.color}' },
};
