/**
 * Design tokens of `ox-channel-list` (`components.oxchannellist` in a preset), from semantic and primitive tokens
 * only. Its rows are Listbox options, its headings the option groups.
 */
export const channelListTokens = {
  root: {
    gap: '1rem',
    transitionDuration: '{transition.duration}',
  },
  heading: {
    color: '{text.muted.color}',
    fontSize: '0.875rem',
    fontWeight: '600',
    padding: '0.25rem 0.5rem',
  },
  channel: {
    gap: '0.5rem',
    padding: '0.375rem 0.5rem',
    borderRadius: '{content.border.radius}',
    color: '{text.muted.color}',
    hoverBackground: '{content.hover.background}',
    hoverColor: '{content.hover.color}',
    unreadColor: '{text.color}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    selectedHoverBackground: '{highlight.focus.background}',
    selectedHoverColor: '{highlight.focus.color}',
    mutedOpacity: '0.6',
  },
  dot: {
    size: '0.5rem',
    background: '{primary.color}',
  },
  focusRing: {
    width: '{focus.ring.width}',
    style: '{focus.ring.style}',
    color: '{focus.ring.color}',
    offset: '{focus.ring.offset}',
    shadow: '{focus.ring.shadow}',
  },
};
