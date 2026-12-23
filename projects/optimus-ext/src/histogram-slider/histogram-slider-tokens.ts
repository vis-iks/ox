/** Design tokens of `ox-histogram-slider` (`components.oxhistogramslider` in a preset), from semantic tokens only. */
export const histogramSliderTokens = {
  transitionDuration: '{transition.duration}',
  bars: { height: '3rem', gap: '2px' },
  bar: {
    borderRadius: '{border.radius.xs}',
    background: 'color-mix(in srgb, {text.color} 15%, transparent)',
    insideBackground: 'color-mix(in srgb, {primary.color} 55%, transparent)',
  },
  labels: { color: '{text.muted.color}', fontSize: '0.875rem' },
};
