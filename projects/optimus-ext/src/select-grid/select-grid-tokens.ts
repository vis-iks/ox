/**
 * Design tokens of `ox-select-grid` (`components.oxselectgrid` in a preset), from semantic and
 * primitive tokens only. A tile takes the colours of an option in Optimus's lists.
 */
export const selectGridTokens = {
  root: { fontSize: '0.875rem', transitionDuration: '{transition.duration}' },
  tile: {
    padding: '0.375rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    hoverColor: '{content.hover.color}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    selectedHoverBackground: '{highlight.focus.background}',
    selectedHoverColor: '{highlight.focus.color}',
    focusRing: {
      width: '{focus.ring.width}',
      style: '{focus.ring.style}',
      color: '{focus.ring.color}',
      offset: '{focus.ring.offset}',
      shadow: '{focus.ring.shadow}',
    },
  },
  thumb: {
    aspectRatio: '4 / 3',
    borderRadius: '{border.radius.sm}',
    background: '{content.hover.background}',
    selectedScale: '0.88',
    currentRingWidth: '2px',
    currentRingColor: '{primary.color}',
  },
  meta: { padding: '0.375rem 0.125rem 0' },
  title: { fontWeight: '500' },
  caption: { color: '{text.muted.color}' },
};
