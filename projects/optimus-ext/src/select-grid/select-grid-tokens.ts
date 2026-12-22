/** Design tokens of `ox-select-grid` (`components.oxselectgrid` in a preset), from semantic and primitive tokens only. */
export const selectGridTokens = {
  root: { fontSize: '0.75rem' },
  tile: {
    padding: '0.25rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    selectedBorderColor: '{primary.color}',
    selectedBackground: '{highlight.background}',
    focusRingColor: '{primary.color}',
  },
  thumb: { aspectRatio: '4 / 3', borderRadius: '{border.radius.sm}', background: '{content.background}' },
  check: { background: '{content.background}', color: '{text.muted.color}', selectedColor: '{primary.color}' },
  title: { fontWeight: '500' },
  caption: { color: '{text.muted.color}' },
};
