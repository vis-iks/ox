/** Design tokens of `ox-calendar` (`components.oxcalendar` in a preset), from semantic and primitive tokens only. */
export const calendarTokens = {
  root: { background: '{content.background}', color: '{text.color}', borderColor: '{content.border.color}' },
  side: { width: '17rem', padding: '1rem', gap: '1.25rem' },
  bar: { padding: '0.5rem 1rem', gap: '0.5rem', minHeight: '3.25rem' },
  title: { fontSize: '0.9375rem', fontWeight: '600' },
  list: { titleColor: '{text.muted.color}', titleFontSize: '0.75rem', gap: '0.5rem', fontSize: '0.875rem' },
};
