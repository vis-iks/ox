/** Design tokens of `ox-stack-trace` (`components.oxstacktrace` in a preset), from semantic and primitive tokens only. */
export const stackTraceTokens = {
  background: '{content.background}',
  borderColor: '{content.border.color}',
  borderRadius: '{content.border.radius}',
  fontSize: '0.8125rem',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  message: { color: 'color-mix(in srgb, {red.500} 78%, {text.color})' },
  frame: { paddingY: '0.0625rem', hoverBackground: '{content.hover.background}', libraryColor: '{text.muted.color}' },
  app: { color: 'color-mix(in srgb, {primary.color} 85%, {text.color})' },
  separator: { color: 'color-mix(in srgb, {amber.500} 40%, {text.color})' },
  kind: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  location: { color: '{text.muted.color}' },
  snippet: { background: '{content.hover.background}', currentBackground: 'color-mix(in srgb, {red.500} 14%, transparent)', numberColor: '{text.muted.color}' },
  status: { color: '{text.muted.color}' },
  focusRingColor: '{primary.color}',
};
