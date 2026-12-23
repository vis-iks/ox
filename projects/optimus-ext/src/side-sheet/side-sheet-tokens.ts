/** Design tokens of `ox-side-sheet` (`components.oxsidesheet` in a preset), from semantic and primitive tokens only. */
export const sideSheetTokens = {
  root: {
    width: '20rem',
    endWidth: '22rem',
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    focusRingColor: '{primary.color}',
    focusRingRadius: '{content.border.radius}',
  },
  head: { minHeight: '3.25rem', padding: '0.5rem 0.75rem 0.5rem 1rem', ownPadding: '0.75rem 1rem 0.25rem', gap: '0.5rem' },
  title: { fontSize: '1.125rem', fontWeight: '600' },
  body: { padding: '0.75rem 1rem 1rem', gap: '0.75rem' },
  grip: { height: '1.25rem', barWidth: '2.5rem', barColor: '{content.border.color}' },
  sheet: { zIndex: '5', borderRadius: '{content.border.radius}', shadow: '{overlay.popover.shadow}' },
  fold: { duration: '0.25s', easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
};
