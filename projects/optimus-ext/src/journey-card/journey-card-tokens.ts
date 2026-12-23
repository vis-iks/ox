/**
 * Design tokens of `ox-journey-card` (`components.oxjourneycard` of a preset). Semantic and primitive tokens
 * only, so one set fits Aura, Lara, Nora and Material alike. The box is that of Optimus's Panel. The chosen
 * card has a ring instead of the highlight ground: the lines and the delays on it keep their own colours.
 */
export const journeyCardTokens = {
  root: {
    padding: '0.75rem 1rem',
    gap: '0.5rem',
    background: '{content.background}',
    color: '{content.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    hoverColor: '{content.hover.color}',
    selectedBorderColor: '{primary.color}',
    transitionDuration: '{transition.duration}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
  },
  times: { fontSize: '1rem', fontWeight: '600', gap: '0.5rem' },
  duration: { fontWeight: '500' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem', gap: '0.25rem 1rem' },
  separator: { color: '{text.muted.color}', size: '0.75rem' },
  colorScheme: {
    light: { cancelled: { color: '{red.600}' }, notice: { color: '{orange.700}' } },
    dark: { cancelled: { color: '{red.400}' }, notice: { color: '{orange.400}' } },
  },
};
