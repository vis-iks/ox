/** Design tokens of `ox-map` (`components.oxmap` in a preset), from semantic and primitive tokens only. */
export const mapTokens = {
  root: {
    height: '24rem',
    background: '{content.hover.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    focusRingColor: '{primary.color}',
  },
  corner: { gap: '0.5rem', inset: '0.5rem' },
  credit: { space: '1.75rem' },
  notice: { padding: '0.375rem 0.75rem', borderRadius: '{border.radius.md}', background: '{content.background}', color: '{text.color}', fontSize: '0.8125rem' },
};
