const focusRing = { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' };

/** Design tokens of `ox-map-layer-list` (`components.oxmaplayerlist` in a preset), from semantic tokens only. Rows as in `tree`, group titles as in `listbox`. */
export const mapLayerListTokens = {
  root: { color: '{text.color}', borderColor: '{content.border.color}', borderRadius: '{content.border.radius}', transitionDuration: '{transition.duration}' },
  group: { color: '{list.option.group.color}', fontWeight: '{list.option.group.font.weight}', fontSize: '0.875rem', hoverBackground: '{content.hover.background}', focusRing },
  row: { gap: '0.5rem', padding: '0.25rem 0.5rem', borderRadius: '{content.border.radius}', background: '{content.background}', hoverBackground: '{content.hover.background}', dragShadow: '{overlay.popover.shadow}' },
  off: { opacity: '0.5' },
  count: { color: '{text.muted.color}', fontSize: '0.875rem' },
  handle: { size: '1.25rem', iconSize: '0.75rem', color: '{text.muted.color}', hoverColor: '{text.color}', borderRadius: '{border.radius.sm}', focusRing },
  toggle: { size: '2rem' },
  busy: { size: '1rem', color: '{primary.color}' },
  slider: { handleSize: '0.875rem', contentSize: '0.625rem' },
  colorScheme: {
    light: { error: { color: '{red.600}' } },
    dark: { error: { color: '{red.400}' } },
  },
};
