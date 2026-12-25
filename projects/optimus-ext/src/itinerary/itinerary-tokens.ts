/**
 * Design tokens of `ox-itinerary` (`components.oxitinerary` in a preset), from semantic and primitive tokens only.
 * The line and its markers are those of Optimus's Timeline, a row under the pointer that of its Listbox.
 */
export const itineraryTokens = {
  root: { color: '{primary.color}', transitionDuration: '{transition.duration}' },
  row: { gap: '0.75rem', padding: '0.5rem', borderRadius: '{content.border.radius}', activeBackground: '{content.hover.background}' },
  time: { width: '2.75rem', fontSize: '0.875rem', color: '{text.muted.color}', fixedColor: '{text.color}', fixedFontWeight: '600' },
  marker: {
    size: '1.75rem',
    fontSize: '0.8125rem',
    fontWeight: '600',
    color: '{primary.contrast.color}',
    ownColor: '{surface.0}',
    doneBackground: '{content.border.color}',
    doneColor: '{text.muted.color}',
    nowColor: '{primary.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
  },
  line: { width: '2px', color: '{content.border.color}' },
  title: { fontWeight: '500' },
  detail: { color: '{text.muted.color}', fontSize: '0.875rem' },
  way: { color: '{text.muted.color}', fontSize: '0.875rem', gap: '0.5rem', minHeight: '1.75rem' },
  drag: { background: '{overlay.popover.background}', color: '{overlay.popover.color}', shadow: '{overlay.navigation.shadow}', placeholderBorderColor: '{form.field.border.color}' },
  colorScheme: {
    light: { problem: { color: '{orange.700}' } },
    dark: { problem: { color: '{orange.400}' } },
  },
};
