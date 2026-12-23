/**
 * Design tokens of `ox-query-input` (`components.oxqueryinput` in a preset), from semantic and
 * primitive tokens only. The field is a form field, its chips are those of `p-autocomplete`, an
 * excluded or unknown one has the ground and text of a `p-tag`, and the list is that of `p-select`.
 */
export const queryInputTokens = {
  root: {
    paddingX: '{form.field.padding.x}',
    paddingY: '{form.field.padding.y}',
    background: '{form.field.background}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    focusBorderColor: '{form.field.focus.border.color}',
    borderRadius: '{form.field.border.radius}',
    shadow: '{form.field.shadow}',
    color: '{form.field.color}',
    placeholderColor: '{form.field.placeholder.color}',
    transitionDuration: '{form.field.transition.duration}',
    focusRing: {
      width: '{form.field.focus.ring.width}',
      style: '{form.field.focus.ring.style}',
      color: '{form.field.focus.ring.color}',
      offset: '{form.field.focus.ring.offset}',
      shadow: '{form.field.focus.ring.shadow}',
    },
  },
  icon: { color: '{form.field.icon.color}', size: '1rem' },
  clear: { width: '2.5rem' },
  button: { focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', shadow: '{focus.ring.shadow}' } },
  chip: { borderRadius: '{border.radius.sm}', paddingX: '0.625rem', fieldOpacity: '0.7', removeSize: '0.75rem' },
  list: {
    maxHeight: '20rem',
    padding: '{list.padding}',
    gap: '{list.gap}',
    background: '{overlay.select.background}',
    borderColor: '{overlay.select.border.color}',
    borderRadius: '{overlay.select.border.radius}',
    color: '{overlay.select.color}',
    shadow: '{overlay.select.shadow}',
  },
  option: { padding: '{list.option.padding}', borderRadius: '{list.option.border.radius}', focusBackground: '{list.option.focus.background}', focusColor: '{list.option.focus.color}' },
  detail: { color: '{text.muted.color}', fontSize: '0.875rem' },
  colorScheme: {
    light: {
      chip: { background: '{surface.100}', color: '{surface.800}' },
      negated: { background: '{red.100}', color: '{red.700}' },
      unknown: { background: '{orange.100}', color: '{orange.700}' },
    },
    dark: {
      chip: { background: '{surface.800}', color: '{surface.0}' },
      negated: { background: 'color-mix(in srgb, {red.500}, transparent 84%)', color: '{red.300}' },
      unknown: { background: 'color-mix(in srgb, {orange.500}, transparent 84%)', color: '{orange.300}' },
    },
  },
};
