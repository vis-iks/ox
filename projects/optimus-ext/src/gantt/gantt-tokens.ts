/** Design tokens of `ox-gantt` (`components.oxgantt` in a preset), from semantic and primitive tokens only. */
export const ganttTokens = {
  fontSize: '0.8125rem',
  label: { width: '10rem', narrowWidth: '7rem', paddingX: '0.5rem', gap: '0.375rem', background: '{content.background}', groupFontWeight: '600' },
  row: { height: 'calc(1.375rem + 1rem)', borderColor: '{content.border.color}', selectedBackground: '{highlight.background}', selectedColor: '{highlight.color}' },
  head: { background: '{content.background}', borderColor: '{content.border.color}' },
  corner: { color: '{text.muted.color}', fontSize: '0.75rem' },
  cell: { color: '{text.muted.color}', fontSize: '0.6875rem', borderColor: '{content.border.color}' },
  band: { color: '{text.color}' },
  weekend: { background: 'color-mix(in srgb, {text.muted.color} 8%, transparent)', lineBackground: 'color-mix(in srgb, {text.muted.color} 6%, transparent)' },
  line: { color: '{content.border.color}' },
  today: { color: '{red.500}', labelColor: '{primary.contrast.color}' },
  arrow: { color: '{text.muted.color}', activeColor: '{primary.color}' },
  bar: {
    tone: '{primary.color}',
    borderRadius: '{border.radius.sm}',
    color: '{text.color}',
    // What the bar's tone is mixed into (18 % for the bar, 45 % for the progress).
    background: '{content.background}',
    fontSize: '0.6875rem',
    focusRingColor: '{primary.color}',
  },
  summary: { background: 'color-mix(in srgb, {text.muted.color} 45%, transparent)' },
  milestone: { color: '{primary.color}', size: '14px' },
  after: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  focusRingColor: '{primary.color}',
};
