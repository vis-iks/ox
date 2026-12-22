/** Design tokens of `ox-swatches` (`components.oxswatches` in a preset), from semantic tokens only. */
export const swatchesTokens = {
  root: { gap: '0.375rem' },
  swatch: {
    size: '1.375rem',
    gapColor: '{content.background}',
    gapWidth: '2px',
    borderColor: '{content.border.color}',
    checkedColor: '{text.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '2px' },
  },
  small: { gap: '0.25rem', size: '1rem' },
};
