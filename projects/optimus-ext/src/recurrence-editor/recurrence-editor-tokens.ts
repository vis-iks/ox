/** Design tokens of `ox-recurrence-editor` (`components.oxrecurrenceeditor` in a preset), from semantic and primitive tokens only. */
export const recurrenceEditorTokens = {
  root: { gap: '0.625rem' },
  grid: { gap: '0.5rem 0.75rem' },
  inline: { gap: '0.5rem' },
  label: { color: '{text.muted.color}', fontSize: '0.875rem' },
  interval: { width: '4.5rem' },
  days: { gap: '0.25rem' },
  preview: {
    gap: '0.375rem',
    padding: '0.625rem 0.75rem',
    borderRadius: '{content.border.radius}',
    background: 'color-mix(in srgb, {primary.color} 7%, transparent)',
    icon: { color: '{primary.color}' },
  },
  next: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  hint: { color: '{text.muted.color}', fontSize: '0.75rem', errorColor: '{red.500}' },
  cron: { maxWidth: '18rem' },
};
