/** Design tokens of `ox-map-directions` (`components.oxmapdirections` in a preset), from semantic and primitive tokens only. */
export const mapDirectionsTokens = {
  root: { gap: '0.75rem', color: '{text.color}' },
  row: {
    padding: '0.625rem 0.75rem',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    accentColor: '{primary.color}',
  },
  time: { fontSize: '1rem' },
  mode: { width: '3rem', height: '2rem', iconSize: '1.25rem', color: '{text.muted.color}', selectedBackground: '{highlight.background}', selectedColor: '{highlight.color}' },
  /** The panel it is in a corner of a map. */
  corner: { width: '22rem', background: '{content.background}', borderColor: '{content.border.color}', borderRadius: '{content.border.radius}', shadow: '{overlay.popover.shadow}' },
  meta: { color: '{text.muted.color}' },
};
