/** Design tokens of `oxRowList` and `oxRow` (`components.oxrowlist` in a preset), from semantic and primitive tokens only. */
export const rowListTokens = {
  row: {
    padding: '0.375rem 0.875rem',
    densePadding: '0.25rem 0.875rem',
    gap: '0.625rem',
    borderColor: '{content.border.color}',
    color: '{text.color}',
    fontSize: '0.8125rem',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    focusRingColor: '{primary.color}',
  },
  name: { fontWeight: '600' },
  meta: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
