/**
 * Design tokens of `ox-message-thread` (`components.oxmessagethread` in a preset), from semantic and
 * primitive tokens only. Days are drawn as Optimus's Divider.
 */
export const messageThreadTokens = {
  root: { background: '{content.background}', color: '{content.color}' },
  muted: { color: '{text.muted.color}' },
  divider: { borderColor: '{content.border.color}', color: '{text.muted.color}', fontSize: '0.875rem', gap: '0.75rem' },
  unread: { color: '{primary.color}', fontWeight: '500' },
  message: { borderRadius: '{content.border.radius}', highlightBackground: 'color-mix(in srgb, {primary.color}, transparent 84%)' },
};
