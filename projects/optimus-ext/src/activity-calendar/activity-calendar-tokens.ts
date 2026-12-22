/**
 * Design tokens of `ox-activity-calendar` (`components.oxactivitycalendar` of a preset;
 * `withOptimusExt` from `optimus-ext/theme` adds them). Semantic and primitive tokens only,
 * so one set fits Aura, Lara, Nora and Material, light and dark.
 */
export const activityCalendarTokens = {
  root: { gap: '0.5rem' },
  title: { fontSize: '0.9375rem', fontWeight: '600' },
  weekday: { color: '{text.muted.color}', fontSize: '0.75rem', fontWeight: '600' },
  cell: { height: '2.25rem', rowGap: '0.375rem' },
  date: { size: '1.75rem', fontSize: '0.8125rem' },
  run: { background: 'color-mix(in srgb, {primary.color} 18%, transparent)' },
  marked: { background: '{primary.color}', color: '{primary.contrast.color}' },
  special: { ringColor: 'color-mix(in srgb, {sky.500} 70%, transparent)', background: 'color-mix(in srgb, {sky.500} 14%, {content.background})', color: '{text.color}' },
  today: { outlineColor: '{primary.color}' },
  future: { color: '{text.muted.color}', opacity: '0.6' },
};
