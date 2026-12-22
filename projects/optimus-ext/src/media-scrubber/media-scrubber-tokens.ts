/**
 * Design tokens of `ox-media-scrubber` (`components.oxmediascrubber` in a preset), from semantic and
 * primitive tokens only. `bar` is the thick bar with a marker line (a recording's timeline), `line`
 * the thin one with a round knob (a video's).
 */
export const mediaScrubberTokens = {
  bar: {
    height: '0.875rem',
    radius: '0.25rem',
    trackBackground: '{content.hover.background}',
    playedBackground: 'color-mix(in srgb, {primary.color} 35%, transparent)',
    thumbWidth: '3px',
    thumbColor: '{primary.color}',
  },
  line: {
    height: '1rem',
    trackHeight: '0.25rem',
    trackHoverHeight: '0.375rem',
    radius: '2px',
    trackBackground: 'color-mix(in srgb, {text.color} 25%, transparent)',
    playedBackground: '{primary.color}',
    thumbSize: '0.75rem',
    thumbColor: '{primary.color}',
  },
  span: { opacity: '0.55', color: '{primary.color}', minWidth: '2px' },
  future: { stripe: 'color-mix(in srgb, {text.color} 12%, transparent)' },
  disabled: { opacity: '0.6' },
  focus: { ringWidth: '2px', ringColor: '{focus.ring.color}', ringOffset: '2px' },
};
