/**
 * Design tokens of `ox-map-markers` and `ox-map-marker` (`components.oxmapmarkers` in a preset;
 * `withOptimusExt` adds them). The severity colours and the ring are drawn in the map's canvas, which
 * reads them as CSS variables (`--p-oxmapmarkers-severity-danger-color`). Semantic and primitive tokens only.
 */
export const mapMarkersTokens = {
  ring: { color: '{primary.color}' },
  severity: {
    info: { color: '{sky.500}' },
    success: { color: '{green.500}' },
    warn: { color: '{amber.500}' },
    danger: { color: '{red.500}' },
    secondary: { color: '{surface.500}' },
  },
  item: { padding: '0.25rem 0.5rem' },
  marker: { color: '{text.color}', focusRingColor: '{primary.color}' },
  dot: { size: '1rem', background: '{primary.color}', borderColor: '{primary.contrast.color}', shadow: '0 1px 3px rgb(0 0 0 / 0.35)' },
};
