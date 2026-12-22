/** Design tokens of `ox-map-swipe` (`components.oxmapswipe` in a preset), from semantic and primitive tokens only. */
export const mapSwipeTokens = {
  label: {
    top: '0.5rem',
    inset: '0.5rem',
    rightInset: '0.5rem',
    padding: '0.125rem 0.5rem',
    borderRadius: '{border.radius.sm}',
    background: 'color-mix(in srgb, {content.background} 85%, transparent)',
    color: '{text.color}',
    fontSize: '0.75rem',
  },
  divider: { width: '0.25rem', background: '{content.background}' },
  handle: {
    size: '2rem',
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    shadow: '0 1px 4px color-mix(in srgb, {surface.950} 25%, transparent)',
  },
};
