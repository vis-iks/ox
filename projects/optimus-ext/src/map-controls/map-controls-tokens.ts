/** Design tokens of `ox-map-controls`, `ox-map-scale` and `ox-map-coordinates` (`components.oxmapcontrols` in a preset), from semantic tokens only, so one set fits every preset. */
export const mapControlsTokens = {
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
  button: { size: '2rem', borderRadius: '{content.border.radius}', color: '{text.color}', hoverBackground: '{content.hover.background}', focusRingColor: '{primary.color}' },
  failed: { color: '{red.500}' },
  scale: { ruleColor: '{text.color}', color: '{text.color}', fontSize: '0.75rem' },
};
