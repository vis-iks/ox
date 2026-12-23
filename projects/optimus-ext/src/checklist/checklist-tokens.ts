/** Design tokens of `ox-checklist` (`components.oxchecklist` in a preset), from semantic and primitive tokens only. */
export const checklistTokens = {
  transitionDuration: '{transition.duration}',
  progress: { gap: '0.75rem', color: '{text.muted.color}', fontSize: '0.875rem', barHeight: '0.375rem', marginBottom: '0.5rem' },
  list: { gap: '{list.gap}' },
  sub: { indent: '1.75rem' },
  item: {
    borderRadius: '{content.border.radius}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' },
  },
  row: { gap: '0.5rem', paddingX: '0.75rem', paddingY: '0.5rem', hoverBackground: '{content.hover.background}' },
  grip: { gutter: '1.5rem', color: '{text.muted.color}' },
  checkbox: { width: '1.25rem' },
  text: { doneColor: '{text.muted.color}' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem', gap: '1rem', todayColor: '{primary.color}' },
  actions: { gap: '0', size: '2rem' },
  empty: { color: '{text.muted.color}' },
  add: { iconColor: '{text.muted.color}', placeholderColor: '{form.field.placeholder.color}', focusBorderColor: '{form.field.focus.border.color}', focusBackground: '{form.field.background}' },
  drag: { background: '{overlay.popover.background}', color: '{overlay.popover.color}', shadow: '{overlay.navigation.shadow}' },
  colorScheme: {
    light: { meta: { overdueColor: '{red.600}' } },
    dark: { meta: { overdueColor: '{red.400}' } },
  },
};
