/** Design tokens of `ox-scheduler-timeline` (`components.oxschedulertimeline` in a preset), from semantic and primitive tokens only. */
export const schedulerTimelineTokens = {
  background: '{content.background}',
  borderColor: '{content.border.color}',
  corner: { fontSize: '0.6875rem', color: '{text.muted.color}' },
  day: { color: '{text.color}', hoverBackground: '{content.hover.background}', todayColor: '{primary.color}' },
  hour: { fontSize: '0.6875rem', color: '{text.muted.color}' },
  resource: { width: '11rem', color: '{text.color}', metaFontSize: '0.6875rem', metaColor: '{text.muted.color}' },
  line: { color: 'color-mix(in srgb, {content.border.color} 55%, transparent)' },
  // The tint every scheduler view gives an event (the same values as `oxscheduler.event`).
  event: {
    background: '{content.background}',
    color: '{text.color}',
    tint: '16%',
    hoverTint: '24%',
    textTint: '35%',
    borderWidth: '3px',
    borderRadius: '3px',
    openColor: '{primary.contrast.color}',
    focusRingWidth: '2px',
    fontSize: '0.75rem',
  },
  warn: { color: '{orange.500}' },
  now: { color: '{red.500}' },
  playhead: { color: '{primary.color}' },
  link: { color: '{purple.500}' },
};
