/** Design tokens of `ox-scheduler-agenda` (`components.oxscheduleragenda` in a preset), from semantic and primitive tokens only. */
export const schedulerAgendaTokens = {
  maxWidth: '56rem',
  padding: '0.5rem 1rem 1rem',
  borderColor: '{content.border.color}',
  date: { padding: '0.625rem 0 0.375rem', fontSize: '0.875rem', color: '{text.color}', background: '{content.background}' },
  today: { background: '{highlight.background}', color: '{highlight.color}', borderRadius: '{content.border.radius}' },
  row: {
    padding: '0.5rem',
    gap: '0.625rem',
    timeWidth: '7.5rem',
    color: '{text.color}',
    hoverBackground: '{content.hover.background}',
    openBackground: '{highlight.background}',
    focusRingColor: '{primary.color}',
  },
  time: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  icon: { color: '{text.muted.color}' },
  where: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
