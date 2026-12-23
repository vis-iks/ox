/** Design tokens of `ox-map-favourites` and `ox-map-favourite-button` (`components.oxmapfavourites` in a preset), from semantic and primitive tokens only. */
export const mapFavouritesTokens = {
  root: { color: '{text.color}', shadow: '{overlay.select.shadow}' },
  panel: { width: '20rem', background: '{content.background}', borderColor: '{content.border.color}', borderRadius: '{content.border.radius}' },
  row: {
    padding: '0.5rem 0.75rem',
    borderRadius: '{border.radius.md}',
    borderColor: '{content.border.color}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    focusRingColor: '{primary.color}',
  },
  chip: { borderColor: '{content.border.color}' },
  icon: { size: '2rem', color: '{primary.color}' },
  meta: { color: '{text.muted.color}' },
  star: { color: '{amber.500}' },
  undo: { background: '{content.hover.background}', color: '{text.color}', borderRadius: '{border.radius.md}' },
};
