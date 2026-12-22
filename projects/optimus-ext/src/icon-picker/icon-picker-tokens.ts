/** Design tokens of `ox-icon-picker` (`components.oxiconpicker` in a preset), from semantic tokens only. */
export const iconPickerTokens = {
  root: { maxWidth: '18rem' },
  trigger: {
    height: '2.25rem',
    background: '{form.field.background}',
    color: '{form.field.color}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    invalidBorderColor: '{form.field.invalid.border.color}',
    borderRadius: '{form.field.border.radius}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '1px' },
  },
  preview: { size: '1.25rem', background: '{highlight.background}', color: '{primary.color}', mutedColor: '{text.muted.color}' },
  panel: { width: '21rem', gap: '0.5rem', borderColor: '{content.border.color}' },
  grid: { gap: '0.25rem', maxHeight: '15rem' },
  tile: { size: '2.375rem', borderRadius: '{content.border.radius}', color: '{text.color}', activeBackground: '{content.hover.background}', selectedColor: '{primary.color}' },
  text: { mutedColor: '{text.muted.color}', monoFontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
};
