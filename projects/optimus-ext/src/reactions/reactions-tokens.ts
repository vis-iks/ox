/**
 * Design tokens of `ox-reactions` and `ox-reaction-picker` (`components.oxreactions` in a preset), from
 * semantic and primitive tokens only. A reaction is a small Chip that can be selected.
 */
export const reactionsTokens = {
  root: { gap: '0.25rem', transitionDuration: '{transition.duration}' },
  chip: {
    height: '1.5rem',
    padding: '0 0.5rem',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '16px',
    color: '{text.color}',
    fontSize: '0.75rem',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedBorderColor: '{primary.color}',
    selectedColor: '{highlight.color}',
  },
  option: { size: '2.25rem', fontSize: '1.25rem', hoverBackground: '{content.hover.background}', selectedBackground: '{highlight.background}' },
  focusRing: {
    width: '{focus.ring.width}',
    style: '{focus.ring.style}',
    color: '{focus.ring.color}',
    offset: '{focus.ring.offset}',
    shadow: '{focus.ring.shadow}',
  },
};
