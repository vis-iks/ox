/** Design tokens of `ox-activity-feed` (`components.oxactivityfeed` in a preset), from semantic tokens only. */
export const activityFeedTokens = {
  root: { fontSize: '0.8125rem' },
  day: { color: '{text.muted.color}', fontSize: '0.6875rem', gap: '0.5rem' },
  row: { paddingY: '0.375rem', gap: '0.5rem' },
  avatar: { size: '1.75rem', fontSize: '0.75rem' },
  thread: { color: '{content.border.color}' },
  system: { size: '1.75rem', color: '{text.muted.color}', background: 'color-mix(in srgb, {text.muted.color} 14%, transparent)' },
  actor: { color: '{text.color}' },
  action: { color: '{text.muted.color}' },
  entity: { color: '{text.color}', linkColor: '{primary.color}' },
  detail: { color: '{text.muted.color}' },
  time: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
