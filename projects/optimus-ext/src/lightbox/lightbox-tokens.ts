/** Design tokens of `ox-lightbox` (`components.oxlightbox` in a preset), from semantic and primitive tokens only. The viewer is dark whatever the theme. */
export const lightboxTokens = {
  root: { background: '{surface.950}', color: '{surface.0}', zIndex: '1000', fontSize: '0.8125rem' },
  bar: { minHeight: '3.25rem', padding: '0.375rem 0.75rem', gap: '0.25rem', shade: 'color-mix(in srgb, {surface.950} 80%, transparent)' },
  title: { fontWeight: '600' },
  muted: { color: '{surface.400}' },
  button: {
    size: '2rem',
    color: '{surface.0}',
    hoverBackground: 'color-mix(in srgb, {surface.0} 12%, transparent)',
    activeBackground: '{highlight.background}',
    activeColor: '{highlight.color}',
    focusRingColor: '{primary.color}',
  },
  stage: { padding: '3.5rem 3.5rem 1rem', phonePadding: '3.25rem 0 3.5rem' },
  panel: { width: '20rem', padding: '1rem', background: '{surface.900}', borderColor: '{surface.800}', borderRadius: '{border.radius.lg}' },
};
