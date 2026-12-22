/** Design tokens of `ox-event-timeline` (`components.oxeventtimeline` in a preset), from semantic and primitive tokens only. */
export const eventTimelineTokens = {
  borderColor: '{content.border.color}',
  background: '{content.background}',
  fontSize: '0.75rem',
  label: { width: '8rem', narrowWidth: '5.5rem', color: '{text.color}', iconColor: '{text.muted.color}', headColor: '{text.muted.color}' },
  axis: { background: 'color-mix(in srgb, {text.muted.color} 6%, transparent)', color: '{text.muted.color}', fontSize: '0.6875rem', height: '1.5rem' },
  gridline: { color: 'color-mix(in srgb, {content.border.color} 50%, transparent)' },
  event: { height: '1rem', fontSize: '0.6875rem', spanTint: '22%', spanColor: '{text.color}' },
  playhead: { color: '{primary.color}' },
  severity: {
    secondary: { color: '{text.muted.color}' },
    info: { color: '{blue.500}' },
    success: { color: '{green.500}' },
    warn: { color: '{amber.500}' },
    danger: { color: '{red.500}' },
    contrast: { color: '{text.color}' },
  },
  empty: { color: '{text.muted.color}' },
  focusRingColor: '{primary.color}',
};
