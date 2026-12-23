/** Design tokens of `ox-status-matrix` (`components.oxstatusmatrix` in a preset), from semantic and primitive tokens only: a table as Optimus draws one, its statuses in the colours of a tag. */
export const statusMatrixTokens = {
  background: '{content.background}',
  color: '{content.color}',
  borderColor: '{content.border.color}',
  transitionDuration: '{transition.duration}',
  header: { fontWeight: '600' },
  hint: { color: '{text.muted.color}', fontSize: '0.875rem' },
  row: { minWidth: '9rem' },
  column: { minWidth: '7rem' },
  cell: { padding: '0.75rem 1rem' },
  status: {
    padding: '0.25rem calc(0.5rem - 1px)',
    gap: '0.5rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    markedBorderColor: '{form.field.border.color}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
  },
  secondary: { iconColor: '{text.muted.color}' },
  legend: { color: '{text.muted.color}', gap: '0.25rem 1rem', padding: '0.75rem 1rem', fontSize: '0.875rem' },
  colorScheme: {
    light: {
      success: { iconColor: '{green.600}' },
      info: { iconColor: '{sky.600}' },
      warn: { iconColor: '{orange.600}', background: '{orange.100}', color: '{orange.700}' },
      danger: { iconColor: '{red.600}', background: '{red.100}', color: '{red.700}' },
    },
    dark: {
      success: { iconColor: '{green.400}' },
      info: { iconColor: '{sky.400}' },
      warn: { iconColor: '{orange.400}', background: 'color-mix(in srgb, {orange.500}, transparent 84%)', color: '{orange.300}' },
      danger: { iconColor: '{red.400}', background: 'color-mix(in srgb, {red.500}, transparent 84%)', color: '{red.300}' },
    },
  },
};
