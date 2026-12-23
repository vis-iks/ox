/** Design tokens of `ox-map-place-list` (`components.oxmapplacelist` in a preset), from semantic and primitive tokens only. */
export const mapPlaceListTokens = {
  root: { color: '{text.color}' },
  head: { padding: '0.5rem 0.75rem' },
  row: {
    padding: '0.5rem 0.75rem',
    gap: '0.75rem',
    borderRadius: '{border.radius.md}',
    borderColor: '{content.border.color}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    focusRingColor: '{primary.color}',
  },
  icon: { size: '2.25rem', background: '{primary.color}', color: '{surface.0}' },
  title: { fontSize: '1rem' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem' },
};
