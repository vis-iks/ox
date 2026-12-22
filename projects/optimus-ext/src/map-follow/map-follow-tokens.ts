/** Design tokens of `ox-map-follow` (`components.oxmapfollow` in a preset), from semantic and primitive tokens only. The map's dot, circle and beam read `dot`, `accuracy` and `beam` too. */
export const mapFollowTokens = {
  root: { gap: '0.375rem' },
  card: {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.25rem',
    gap: '0.125rem',
  },
  button: { size: '2rem', borderRadius: '{content.border.radius}', focusRingColor: '{primary.color}' },
  active: { background: '{primary.color}', color: '{primary.contrast.color}', hoverBackground: '{primary.hover.color}' },
  problem: { padding: '0.375rem 0.625rem', borderRadius: '{content.border.radius}', borderColor: '{red.500}', fontSize: '0.8125rem' },
  dot: { color: '{primary.color}', haloColor: '{content.background}' },
  accuracy: { color: '{primary.color}' },
  beam: { color: '{primary.color}' },
};
