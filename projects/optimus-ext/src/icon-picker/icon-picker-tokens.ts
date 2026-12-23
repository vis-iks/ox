/**
 * Design tokens of `ox-icon-picker` (`components.oxiconpicker` in a preset), from semantic tokens
 * only: the field is that of `p-select`, a tile has the states of its options.
 */
export const iconPickerTokens = {
  root: { maxWidth: '18rem' },
  field: {
    paddingX: '{form.field.padding.x}',
    paddingY: '{form.field.padding.y}',
    gap: '0.5rem',
    dropdownWidth: '2.5rem',
    background: '{form.field.background}',
    disabledBackground: '{form.field.disabled.background}',
    color: '{form.field.color}',
    disabledColor: '{form.field.disabled.color}',
    placeholderColor: '{form.field.placeholder.color}',
    iconColor: '{form.field.icon.color}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    focusBorderColor: '{form.field.focus.border.color}',
    invalidBorderColor: '{form.field.invalid.border.color}',
    borderRadius: '{form.field.border.radius}',
    shadow: '{form.field.shadow}',
    transitionDuration: '{form.field.transition.duration}',
    focusRing: {
      width: '{form.field.focus.ring.width}',
      style: '{form.field.focus.ring.style}',
      color: '{form.field.focus.ring.color}',
      offset: '{form.field.focus.ring.offset}',
      shadow: '{form.field.focus.ring.shadow}',
    },
  },
  button: { focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' } },
  panel: { width: '20rem', gap: '0.75rem' },
  grid: { gap: '{list.gap}', maxHeight: '16rem' },
  group: { color: '{list.option.group.color}', fontWeight: '{list.option.group.font.weight}', fontSize: '0.875rem' },
  tile: {
    borderRadius: '{list.option.border.radius}',
    color: '{list.option.color}',
    activeBackground: '{list.option.focus.background}',
    activeColor: '{list.option.focus.color}',
    selectedBackground: '{list.option.selected.background}',
    selectedColor: '{list.option.selected.color}',
    selectedActiveBackground: '{list.option.selected.focus.background}',
    selectedActiveColor: '{list.option.selected.focus.color}',
  },
  text: { mutedColor: '{text.muted.color}', fontSize: '0.875rem' },
};
