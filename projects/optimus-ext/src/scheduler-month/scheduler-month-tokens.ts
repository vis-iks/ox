/** Design tokens of `ox-scheduler-month` (`components.oxschedulermonth` in a preset), from semantic and primitive tokens only. */
export const schedulerMonthTokens = {
  borderColor: '{content.border.color}',
  hoverBackground: '{content.hover.background}',
  weekday: { padding: '0.5rem', fontSize: '0.75rem', color: '{text.muted.color}' },
  cell: { minHeight: '5.5rem', padding: '0.25rem', outsideBackground: 'color-mix(in srgb, {text.color} 3%, transparent)' },
  number: { fontSize: '0.8125rem', color: '{text.color}', mutedColor: '{text.muted.color}', todayBackground: '{primary.color}', todayColor: '{primary.contrast.color}' },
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
    plainColor: '{text.color}',
  },
  time: { color: '{text.muted.color}' },
};
