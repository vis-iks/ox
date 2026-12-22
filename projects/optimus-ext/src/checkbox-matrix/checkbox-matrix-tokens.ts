/** Design tokens of `ox-checkbox-matrix` (`components.oxcheckboxmatrix` in a preset), from semantic and primitive tokens only. */
export const checkboxMatrixTokens = {
  background: '{content.background}',
  borderColor: '{content.border.color}',
  fontSize: '0.8125rem',
  cell: { padding: '0.375rem 0.75rem', checkedBackground: 'color-mix(in srgb, {primary.color} 6%, {content.background})' },
  header: { fontSize: '0.75rem', mutedColor: '{text.muted.color}' },
  row: { minWidth: '12rem', hoverBackground: '{content.hover.background}' },
  column: { minWidth: '7rem' },
  group: { background: 'color-mix(in srgb, {text.color} 4%, {content.background})' },
  lock: { color: '{text.muted.color}', focusRingColor: '{primary.color}' },
};
