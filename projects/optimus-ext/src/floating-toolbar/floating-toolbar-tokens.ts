/**
 * Design tokens of `p-toolbar[oxFloating]` (`components.oxfloatingtoolbar` in a preset), from
 * semantic tokens only, so one set fits every preset. The shadow is the overlay's, so a floating
 * toolbar looks as raised as a popover.
 */
export const floatingToolbarTokens = {
  root: {
    inset: '0.5rem',
    zIndex: '3',
    gap: '0.25rem',
    padding: '0.25rem',
    minHeight: '2.5rem',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    color: '{text.color}',
    shadow: '{overlay.popover.shadow}',
    fontSize: '0.8125rem',
  },
  separator: { color: '{content.border.color}' },
};
