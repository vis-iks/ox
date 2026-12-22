/** Design tokens of `ox-datetime-picker` (`components.oxdatetimepicker` in a preset), from semantic tokens only. */
export const datetimePickerTokens = {
  root: { minWidth: '12rem' },
  trigger: {
    minHeight: '2.25rem',
    padding: '0.375rem 0.75rem',
    gap: '0.5rem',
    background: '{form.field.background}',
    color: '{form.field.color}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    borderRadius: '{form.field.border.radius}',
    placeholderColor: '{form.field.placeholder.color}',
    invalidBorderColor: '{form.field.invalid.border.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '1px' },
  },
  panel: { gap: '0.5rem', bodyGap: '0.75rem', borderColor: '{content.border.color}' },
  list: { width: '2.75rem', maxHeight: '14.5rem', gap: '1px' },
  item: {
    height: '1.75rem',
    borderRadius: '{content.border.radius}',
    color: '{text.color}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{primary.color}',
    selectedColor: '{primary.contrast.color}',
    blockedOpacity: '0.35',
  },
};
