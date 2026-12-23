/** Design tokens of `ox-map-search` (`components.oxmapsearch` in a preset), from semantic and primitive tokens only. */
export const mapSearchTokens = {
  root: { maxWidth: '26rem' },
  field: {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    focusBorderColor: '{primary.color}',
    borderRadius: '{border.radius.lg}',
    shadow: '{overlay.select.shadow}',
  },
  panel: {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.select.shadow}',
    maxHeight: 'min(24rem, 60vh)',
    padding: '0.25rem',
  },
  option: {
    color: '{text.color}',
    padding: '0.375rem 0.5rem',
    gap: '0.75rem',
    borderRadius: '{border.radius.md}',
    activeBackground: '{highlight.background}',
    activeColor: '{highlight.color}',
  },
  icon: { size: '2.25rem', background: '{primary.color}', color: '{surface.0}' },
  title: { fontSize: '1rem' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem' },
  group: { color: '{text.muted.color}', fontSize: '0.875rem' },
};
