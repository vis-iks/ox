/**
 * Design tokens of `ox-booking-card` (`components.oxbookingcard` of a preset). Semantic and primitive tokens
 * only, so one set fits Aura, Lara, Nora and Material alike. The box is that of Optimus's Panel, the line
 * between both ends that of its Timeline.
 */
export const bookingCardTokens = {
  root: { background: '{content.background}', color: '{content.color}', borderColor: '{content.border.color}', borderRadius: '{content.border.radius}' },
  head: { padding: '0.75rem 1rem', gap: '0.75rem' },
  icon: { size: '2.25rem', background: '{content.hover.background}', color: '{text.muted.color}', borderRadius: '{content.border.radius}' },
  title: {
    fontWeight: '600',
    hoverColor: '{primary.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
  },
  by: { color: '{text.muted.color}', fontSize: '0.875rem' },
  body: { padding: '0.25rem 1rem 0.875rem', gap: '0.75rem' },
  main: { fontSize: '1.25rem', fontWeight: '600' },
  detail: { color: '{text.muted.color}', fontSize: '0.875rem' },
  way: { color: '{content.border.color}', width: '2px', textColor: '{text.muted.color}', fontSize: '0.875rem', minWidth: '4.5rem' },
  foot: { padding: '0.75rem 1rem', gap: '0.75rem 1.5rem', borderColor: '{content.border.color}', labelColor: '{text.muted.color}', labelFontSize: '0.75rem', valueFontSize: '0.875rem' },
  cancelled: { color: '{text.muted.color}' },
  colorScheme: {
    light: { notice: { color: '{orange.700}' } },
    dark: { notice: { color: '{orange.400}' } },
  },
};
