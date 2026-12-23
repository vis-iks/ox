/**
 * Design tokens of `ox-message-bubble` (`components.oxmessagebubble` in a preset), from semantic and
 * primitive tokens only.
 */
export const messageBubbleTokens = {
  root: { padding: '0.5rem 0.75rem', borderRadius: '{border.radius.xl}', joinedRadius: '{border.radius.xs}', color: '{text.color}', fontSize: '0.875rem', transitionDuration: '{transition.duration}' },
  author: { fontSize: '0.875rem', fontWeight: '600' },
  meta: { color: '{text.muted.color}', fontSize: '0.75rem' },
  avatar: { size: '2rem' },
  outlined: { borderColor: '{content.border.color}', color: '{text.muted.color}' },
  colorScheme: {
    light: { root: { background: '{surface.100}' }, mine: { background: '{primary.100}' } },
    dark: { root: { background: '{surface.800}' }, mine: { background: 'color-mix(in srgb, {primary.color}, transparent 76%)' } },
  },
};
