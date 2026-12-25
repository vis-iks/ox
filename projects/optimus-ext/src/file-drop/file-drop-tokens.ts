/**
 * Design tokens of `ox-file-drop` and `oxFileTarget` (`components.oxfiledrop` of a preset). The box is a form
 * field, dashed; with a file over it, it is a selected option.
 */
export const fileDropTokens = {
  root: { gap: '0.5rem', transitionDuration: '{transition.duration}' },
  box: {
    gap: '0.75rem',
    padding: '1.75rem 1rem',
    smallPadding: '0.5rem 0.75rem',
    borderColor: '{form.field.border.color}',
    borderRadius: '{content.border.radius}',
    background: 'transparent',
    color: '{text.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    hoverBackground: '{content.hover.background}',
    overBorderColor: '{primary.color}',
    overBackground: '{highlight.background}',
    overColor: '{highlight.color}',
    disabledBackground: '{form.field.disabled.background}',
    disabledColor: '{form.field.disabled.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' },
  },
  icon: { size: '1.5rem', smallSize: '1rem', color: '{text.muted.color}' },
  label: { color: '{primary.color}', fontWeight: '500' },
  hint: { color: '{text.muted.color}', fontSize: '0.875rem' },
  refused: { fontSize: '0.875rem' },
  veil: { background: 'color-mix(in srgb, {content.background}, transparent 12%)', borderColor: '{primary.color}', borderRadius: '{content.border.radius}', color: '{text.color}', fontWeight: '600', zIndex: '1' },
  colorScheme: {
    light: { refused: { color: '{red.600}' } },
    dark: { refused: { color: '{red.400}' } },
  },
};
