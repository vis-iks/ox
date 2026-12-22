/** Design tokens of `ox-filmstrip` (`components.oxfilmstrip` in a preset), from semantic and primitive tokens only. */
export const filmstripTokens = {
  root: { gap: '0.25rem', fontSize: '0.6875rem' },
  strip: { gap: '0.375rem', padding: '0.25rem 0.125rem' },
  frame: {
    width: '6.5rem',
    padding: '0.125rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    currentBorderColor: '{primary.color}',
  },
  thumb: { aspectRatio: '16 / 9', borderRadius: '0.25rem', background: '{content.hover.background}' },
  caption: { color: '{text.muted.color}', currentColor: '{text.color}' },
  focus: { ringWidth: '2px', ringColor: '{focus.ring.color}', ringOffset: '1px' },
};
