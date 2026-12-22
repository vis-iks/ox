/** Design tokens of `ox-span-waterfall` (`components.oxspanwaterfall` in a preset), from semantic and primitive tokens only. */
export const spanWaterfallTokens = {
  background: 'transparent',
  borderColor: '{content.border.color}',
  fontSize: '0.75rem',
  summary: { color: '{text.muted.color}', totalColor: '{text.color}', fontSize: '0.75rem', paddingX: '0.5rem', paddingY: '0.375rem' },
  head: { background: '{content.background}', color: '{text.muted.color}' },
  hoverBackground: '{content.hover.background}',
  selected: { background: '{highlight.background}', color: '{highlight.color}' },
  row: { paddingY: '0.25rem' },
  indent: '0.875rem',
  group: { background: 'color-mix(in srgb, {text.muted.color} 14%, transparent)', fontSize: '0.6875rem', borderRadius: '{border.radius.sm}' },
  bar: { height: '0.625rem', borderRadius: '2px', color: 'color-mix(in srgb, {text.muted.color} 45%, transparent)', criticalColor: '{primary.color}' },
  duration: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  error: { color: '{red.500}' },
  empty: { color: '{text.muted.color}' },
  focusRingColor: '{primary.color}',
};
