/** Design tokens of `ox-pan-zoom` (`components.oxpanzoom` in a preset), from semantic and primitive tokens only. */
export const panZoomTokens = {
  root: { background: 'transparent' },
  dock: { offset: '0.625rem', gap: '0.375rem' },
  card: {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.25rem',
    gap: '0.25rem',
  },
  button: { size: '2rem', borderRadius: '{content.border.radius}', color: '{text.muted.color}', iconSize: '0.875rem', hoverBackground: '{content.hover.background}', hoverColor: '{text.color}', focusRingColor: '{primary.color}' },
  zoom: { color: '{text.muted.color}', fontSize: '0.75rem', minWidth: '2.75rem' },
  focusRing: { color: '{primary.color}' },
};
