/**
 * Design tokens of `ox-panorama-viewer`, in the shape of an Optimus component's
 * (`components.oxpanoramaviewer` of a preset; `withOptimusExt` from `optimus-ext/theme`
 * adds them). They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora
 * and Material alike.
 */
export const panoramaViewerTokens = {
  root: { minHeight: '12rem', borderRadius: '{border.radius.md}' },
  compass: {
    offset: '0.5rem',
    padding: '0.125rem 0.375rem',
    borderRadius: '{border.radius.sm}',
    fontSize: '0.75rem',
  },
  colorScheme: {
    light: {
      root: { background: '{surface.100}' },
      compass: { background: '{content.background}', color: '{text.color}' },
    },
    dark: {
      root: { background: '{surface.800}' },
      compass: { background: '{content.background}', color: '{text.color}' },
    },
  },
};
