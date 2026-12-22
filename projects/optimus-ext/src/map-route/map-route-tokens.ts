/**
 * Design tokens of `ox-map-route` (`components.oxmaproute` in a preset; `withOptimusExt` adds them). The
 * colours of the lines are drawn in the map's canvas, which reads them as CSS variables
 * (`--p-oxmaproute-line-color`). Semantic and primitive tokens only.
 */
export const mapRouteTokens = {
  line: { color: '{primary.color}' },
  alternative: { color: '{surface.400}' },
  casing: { color: '{content.background}' },
  done: { opacity: '0.45' },
  item: { padding: '0.25rem 0.5rem' },
};
