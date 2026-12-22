/** Design tokens of `ox-inspector` (`components.oxinspector` in a preset), from semantic and primitive tokens only. */
export const inspectorTokens = {
  root: {
    width: '22rem',
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    shadow: '{overlay.modal.shadow}',
    focusRingColor: '{primary.color}',
    focusRingRadius: '{content.border.radius}',
  },
  header: { padding: '0.75rem 0.875rem 0.625rem', gap: '0.5rem' },
  title: { fontSize: '1rem', fontWeight: '600' },
  subtitle: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  actions: { padding: '0 0.875rem 0.625rem', gap: '0.375rem' },
  sheet: { borderRadius: '{border.radius.xl}' },
  grabber: { color: '{content.border.color}' },
};
