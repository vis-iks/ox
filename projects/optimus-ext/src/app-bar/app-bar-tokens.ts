/** Design tokens of `ox-app-bar` and its parts (`components.oxappbar` in a preset), from semantic and primitive tokens only. */
export const appBarTokens = {
  root: {
    height: '4rem',
    padding: '1.5rem',
    phonePadding: '0.75rem',
    gap: '0.75rem',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    color: '{text.color}',
    mutedColor: '{text.muted.color}',
    focusRingColor: '{primary.color}',
  },
  page: { gap: '1.5rem' },
  title: { gap: '0.5rem', fontSize: '1rem', fontWeight: '650' },
  tabs: { gap: '1.25rem', rowHeight: '2.5rem', activeColor: '{text.color}', activeBorderColor: '{primary.color}', activeFontWeight: '600' },
  actions: { gap: '0.5rem' },
  end: { gap: '0.9rem', phoneGap: '0.5rem' },
  button: { size: '2.25rem', fontSize: '1.05rem', hoverBackground: '{content.hover.background}', hoverColor: '{text.color}' },
  badge: { background: '{red.500}', color: '{surface.0}', fontSize: '0.5625rem' },
};
