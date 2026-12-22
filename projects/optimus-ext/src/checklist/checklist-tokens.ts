/** Design tokens of `ox-checklist` (`components.oxchecklist` in a preset), from semantic and primitive tokens only. */
export const checklistTokens = {
  gap: '0.5rem',
  progress: { gap: '0.75rem', color: '{text.muted.color}', fontSize: '0.75rem', barHeight: '0.375rem' },
  sub: { indent: '1.75rem', paddingLeft: '0.375rem', borderColor: '{content.border.color}' },
  item: { borderRadius: '{border.radius.md}', background: '{content.background}', focusRingColor: '{primary.color}' },
  row: { gap: '0.5rem', paddingX: '0.25rem', paddingY: '0.5rem', borderColor: '{content.border.color}' },
  grip: { color: '{text.muted.color}', fontSize: '0.75rem' },
  text: { fontSize: '0.8125rem', doneColor: '{text.muted.color}' },
  meta: { color: '{text.muted.color}', fontSize: '0.6875rem', gap: '0.75rem', overdueColor: '{red.500}', todayColor: '{primary.color}' },
  actions: { gap: '0.25rem', size: '2rem', opacity: '0.35' },
  empty: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  add: { gap: '0.5rem' },
};
