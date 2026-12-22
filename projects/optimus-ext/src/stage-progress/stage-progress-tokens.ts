/** Design tokens of `ox-stage-progress` (`components.oxstageprogress` in a preset), from semantic and primitive tokens only. */
export const stageProgressTokens = {
  summary: { fontSize: '0.75rem' },
  step: {
    padding: '0.25rem',
    borderRadius: '{border.radius.md}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    focusRingColor: '{primary.color}',
  },
  row: { paddingY: '0.375rem' },
  marker: { size: '1.5rem', fontSize: '0.75rem', background: '{content.background}' },
  connector: { background: '{content.border.color}' },
  label: { color: '{text.color}', fontSize: '0.8125rem' },
  meta: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  retry: { color: '{amber.500}' },
  pending: { color: '{text.muted.color}' },
  running: { color: '{blue.500}' },
  succeeded: { color: '{green.500}' },
  failed: { color: '{red.500}' },
  skipped: { color: '{text.muted.color}' },
};
