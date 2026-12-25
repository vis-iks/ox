/** Design tokens of `ox-opening-hours` (`components.oxopeninghours` in a preset), from semantic and primitive tokens only. */
export const openingHoursTokens = {
  root: { gap: '0.5rem', transitionDuration: '{transition.duration}' },
  summary: {
    gap: '0.5rem',
    padding: '0.25rem 0.5rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    hoverColor: '{content.hover.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' },
  },
  state: { fontWeight: '500' },
  detail: { color: '{text.muted.color}' },
  icon: { color: '{text.muted.color}', size: '0.75rem' },
  week: { gap: '0.25rem 1rem', fontSize: '0.875rem' },
  day: { color: '{text.muted.color}', todayColor: '{text.color}', todayFontWeight: '600' },
  colorScheme: {
    light: { state: { openColor: '{green.700}', soonColor: '{orange.700}', closedColor: '{red.600}' } },
    dark: { state: { openColor: '{green.400}', soonColor: '{orange.400}', closedColor: '{red.400}' } },
  },
};
