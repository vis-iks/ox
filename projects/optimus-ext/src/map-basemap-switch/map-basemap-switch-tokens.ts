/** Design tokens of `ox-map-basemap-switch` (`components.oxmapbasemapswitch` in a preset), from semantic and primitive tokens only. */
export const mapBasemapSwitchTokens = {
  button: {
    width: '5.75rem',
    gap: '0.125rem',
    padding: '0.1875rem',
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
    hoverBorderColor: '{primary.color}',
    focusRingColor: '{primary.color}',
  },
  thumb: { borderRadius: '{border.radius.sm}', background: '{content.hover.background}', color: '{text.muted.color}' },
  label: { color: '{text.color}', fontSize: '0.6875rem' },
  panel: { gap: '0.25rem' },
  option: { padding: '0.25rem', borderRadius: '{content.border.radius}', hoverBackground: '{content.hover.background}', selectedBorderColor: '{primary.color}', selectedBackground: '{highlight.background}' },
  colorScheme: {
    light: { thumb: { tonedFilter: 'grayscale(0.85) contrast(0.9)' } },
    dark: { thumb: { tonedFilter: 'grayscale(0.85) invert(0.92) contrast(0.9)' } },
  },
};
