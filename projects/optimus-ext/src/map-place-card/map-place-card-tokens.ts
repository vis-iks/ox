/** Design tokens of `ox-map-place-card` (`components.oxmapplacecard` in a preset), from semantic and primitive tokens only. */
export const mapPlaceCardTokens = {
  root: {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.select.shadow}',
    compactWidth: '19rem',
  },
  icon: { size: '2.5rem', background: '{primary.color}', color: '{surface.0}' },
  title: { fontSize: '1rem', fullFontSize: '1.25rem' },
  fact: { fontSize: '0.875rem', minHeight: '2.75rem', linkColor: '{primary.color}' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem', background: '{content.hover.background}' },
  section: { padding: '1rem' },
};
