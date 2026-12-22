/** Design tokens of `ox-map-filter` (`components.oxmapfilter` in a preset), from semantic and primitive tokens only. */
export const mapFilterTokens = {
  /** `cornerWidth` is its width in a corner of a map, where it would otherwise follow its longest text. */
  root: { gap: '0.625rem', cornerWidth: '22.5rem' },
  chips: { gap: '0.25rem' },
  chip: {
    height: '1.875rem',
    paddingX: '0.625rem',
    gap: '0.375rem',
    fontSize: '0.8125rem',
    borderRadius: '1rem',
    borderColor: '{content.border.color}',
    background: '{content.background}',
    color: '{text.color}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    selectedBorderColor: '{primary.color}',
    focusRingColor: '{primary.color}',
  },
  count: { color: '{text.muted.color}', fontSize: '0.75rem' },
  pill: {
    padding: '0.125rem 0.75rem',
    borderRadius: '2rem',
    borderColor: '{content.border.color}',
    background: '{content.background}',
    color: '{text.color}',
    shadow: '{overlay.select.shadow}',
    fontSize: '0.8125rem',
  },
  panel: { padding: '0.75rem', borderRadius: '{content.border.radius}', maxHeight: 'min(28rem, 60vh)' },
};
