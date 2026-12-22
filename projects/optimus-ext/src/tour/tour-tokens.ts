/** Design tokens of `ox-tour` (`components.oxtour` in a preset), from semantic tokens only, so one set fits every preset. */
export const tourTokens = {
  mask: { background: '{mask.background}' },
  spot: { borderColor: '{primary.color}', borderWidth: '2px', borderRadius: '{content.border.radius}', padding: '6px' },
  card: {
    width: '20rem',
    padding: '{overlay.popover.padding}',
    gap: '0.5rem',
    background: '{overlay.popover.background}',
    borderColor: '{overlay.popover.border.color}',
    borderRadius: '{overlay.popover.border.radius}',
    color: '{overlay.popover.color}',
    shadow: '{overlay.popover.shadow}',
  },
  count: { color: '{text.muted.color}', fontSize: '0.75rem' },
  title: { fontSize: '1rem', fontWeight: '600' },
  text: { color: '{text.muted.color}', fontSize: '0.875rem', lineHeight: '1.45' },
  hints: { color: '{text.muted.color}', fontSize: '0.75rem', gap: '0.75rem' },
};
