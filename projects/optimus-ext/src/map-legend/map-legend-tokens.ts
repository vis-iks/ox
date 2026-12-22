/** Design tokens of `ox-map-legend` and `ox-map-legend-swatch` (`components.oxmaplegend` in a preset), from semantic tokens only. */
export const mapLegendTokens = {
  root: {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.5rem 0.75rem',
    gap: '0.5rem',
    maxWidth: '16rem',
    fontSize: '0.8125rem',
    focusRingColor: '{primary.color}',
  },
  title: { fontWeight: '600' },
  groupTitle: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  entry: { gap: '0.25rem' },
  hidden: { opacity: '0.5' },
  scale: { height: '0.5rem', borderRadius: '0.25rem' },
  tick: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  swatch: { width: '1.75rem', height: '1.25rem', discSize: '1rem', iconColor: '{surface.0}' },
};
