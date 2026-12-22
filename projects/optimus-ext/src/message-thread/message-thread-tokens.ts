/** Design tokens of `ox-message-thread` (`components.oxmessagethread` in a preset), from semantic and primitive tokens only. */
export const messageThreadTokens = {
  muted: { color: '{text.muted.color}' },
  hoverBackground: '{content.hover.background}',
  divider: { background: '{content.background}', borderColor: '{content.border.color}', color: '{text.muted.color}', fontSize: '0.75rem' },
  unread: { background: '{highlight.background}', color: '{highlight.color}' },
  author: { color: '{primary.color}' },
  bubble: { borderRadius: '1rem', joinedRadius: '0.3125rem', color: '{text.color}', fontSize: '0.875rem' },
  avatar: { background: '{primary.color}', color: '{primary.contrast.color}' },
  focusRingColor: '{primary.color}',
  scroll: { background: 'color-mix(in srgb, {primary.color} 5%, color-mix(in srgb, {text.color} 4%, {content.background}))' },
  note: { color: '{text.muted.color}', background: 'color-mix(in srgb, {text.color} 6%, {content.background})' },
  quote: { borderColor: '{primary.color}', background: 'color-mix(in srgb, {text.color} 6%, transparent)', hoverBackground: 'color-mix(in srgb, {text.color} 10%, transparent)' },
  colorScheme: {
    light: { bubble: { in: { background: '{content.background}' }, out: { background: 'color-mix(in srgb, {primary.color} 18%, {content.background})' } } },
    dark: { bubble: { in: { background: 'color-mix(in srgb, {text.color} 9%, {content.background})' }, out: { background: 'color-mix(in srgb, {primary.color} 26%, {content.background})' } } },
  },
};
