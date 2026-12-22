/** Design tokens of `ox-map-reach` (`components.oxmapreach` in a preset), from semantic and primitive tokens only. */
export const mapReachTokens = {
  root: {
    gap: '0.625rem',
    padding: '0.625rem 0.75rem',
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
  },
  legend: { gap: '0.875rem', fontSize: '0.8125rem' },
  swatch: { size: '0.75rem', borderRadius: '{border.radius.xs}', opacity: '0.85' },
  status: { color: '{text.muted.color}', fontSize: '0.8125rem', errorColor: '{red.500}' },
};
