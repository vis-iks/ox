/**
 * Design tokens of `ox-video-player` (`components.oxvideoplayer` in a preset), from semantic and
 * primitive tokens only. The controls sit over the picture on a dark shade, whatever the theme.
 */
export const videoPlayerTokens = {
  root: { fullscreenBackground: '{surface.950}' },
  video: { background: '{surface.950}' },
  bar: {
    padding: '1.5rem 0.75rem 0.375rem',
    shade: 'color-mix(in srgb, {surface.950} 75%, transparent)',
    color: '{surface.0}',
    mutedColor: '{surface.300}',
    transition: '200ms',
  },
  button: {
    color: '{surface.0}',
    hoverBackground: 'color-mix(in srgb, {surface.0} 14%, transparent)',
    focusRingColor: '{primary.color}',
  },
  scrubber: { trackBackground: 'color-mix(in srgb, {surface.0} 30%, transparent)' },
  start: { size: '4rem', background: 'color-mix(in srgb, {surface.950} 55%, transparent)', color: '{surface.0}' },
};
