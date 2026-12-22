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
  icon: { size: '2rem', background: '{primary.color}', color: '{primary.contrast.color}' },
  title: { fontSize: '0.9375rem', fullFontSize: '1.125rem' },
  fact: { fontSize: '0.8125rem' },
  meta: { color: '{text.muted.color}', fontSize: '0.75rem', background: '{content.hover.background}' },
  section: { padding: '0.75rem' },
  actions: { padding: '0.25rem 0.5rem' },
};
