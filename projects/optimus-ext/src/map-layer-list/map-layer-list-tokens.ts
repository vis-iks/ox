/** Design tokens of `ox-map-layer-list` (`components.oxmaplayerlist` in a preset), from semantic tokens only. */
export const mapLayerListTokens = {
  root: { color: '{text.color}', borderColor: '{content.border.color}', focusRingColor: '{primary.color}' },
  group: { color: '{text.muted.color}', fontSize: '0.6875rem' },
  row: { minHeight: '2.25rem', borderRadius: '{content.border.radius}', background: '{content.background}', hoverBackground: '{content.hover.background}', dragShadow: '{overlay.popover.shadow}' },
  off: { opacity: '0.5' },
  count: { color: '{text.muted.color}' },
  error: { color: '{red.500}' },
  slider: { handleSize: '0.875rem', contentSize: '0.625rem', trackSize: '0.1875rem' },
};
