/** Design tokens of `ox-snackbar` (`components.oxsnackbar` in a preset), from semantic and primitive tokens only: a small Popover at the bottom of the window. */
export const snackbarTokens = {
  root: { inset: '1.25rem', zIndex: '1200' },
  bar: {
    gap: '0.5rem',
    padding: '0.375rem 0.5rem 0.375rem 1rem',
    minHeight: '2.75rem',
    maxWidth: '40rem',
    background: '{overlay.popover.background}',
    borderColor: '{overlay.popover.border.color}',
    borderRadius: '{overlay.popover.border.radius}',
    color: '{overlay.popover.color}',
    shadow: '{overlay.popover.shadow}',
    duration: '200ms',
  },
};
