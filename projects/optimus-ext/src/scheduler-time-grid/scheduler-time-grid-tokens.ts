/** Design tokens of `ox-scheduler-time-grid` (`components.oxschedulertimegrid` in a preset), from semantic and primitive tokens only. */
export const schedulerTimeGridTokens = {
  borderColor: '{content.border.color}',
  head: { padding: '0.5rem 0.25rem', color: '{text.muted.color}', todayColor: '{primary.color}' },
  weekday: { fontSize: '0.75rem' },
  dayNumber: { size: '1.75rem', fontSize: '1rem', color: '{text.color}', hoverBackground: '{content.hover.background}', todayBackground: '{primary.color}', todayColor: '{primary.contrast.color}' },
  resource: { color: '{text.color}', metaFontSize: '0.6875rem', metaColor: '{text.muted.color}' },
  allDay: { labelFontSize: '0.6875rem', labelColor: '{text.muted.color}' },
  hour: { fontSize: '0.6875rem', color: '{text.muted.color}' },
  column: {
    todayBackground: 'color-mix(in srgb, {primary.color} 4%, transparent)',
    offHoursBackground: 'color-mix(in srgb, {text.color} 4%, transparent)',
    halfHourColor: 'color-mix(in srgb, {content.border.color} 45%, transparent)',
  },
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
  backdrop: { tint: '7%', hoverTint: '13%', openTint: '22%', color: '{text.muted.color}', openColor: '{text.color}' },
  dragOutlineColor: '{primary.color}',
  now: { color: '{red.500}' },
};
