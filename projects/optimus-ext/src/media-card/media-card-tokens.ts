/**
 * Design tokens of `ox-media-card` (`components.oxmediacard` in a preset), from semantic and primitive tokens
 * only. A Card without its frame: the picture is the box. The mark on it is a Tag.
 */
export const mediaCardTokens = {
  root: {
    gap: '0.75rem',
    color: '{content.color}',
    transitionDuration: '{transition.duration}',
  },
  picture: {
    borderRadius: '{border.radius.xl}',
    background: '{content.border.color}',
  },
  badge: {
    background: 'rgba(0, 0, 0, 0.75)',
    color: '#ffffff',
    borderRadius: '{border.radius.sm}',
    padding: '0.125rem 0.375rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    inset: '0.5rem',
    liveBackground: '{red.600}',
    liveColor: '#ffffff',
  },
  progress: {
    height: '4px',
    background: '{primary.color}',
    trackBackground: 'rgba(255, 255, 255, 0.5)',
  },
  title: {
    fontWeight: '600',
  },
  detail: {
    color: '{text.muted.color}',
    fontSize: '0.875rem',
  },
  focusRing: {
    width: '{focus.ring.width}',
    style: '{focus.ring.style}',
    color: '{focus.ring.color}',
    offset: '{focus.ring.offset}',
    shadow: '{focus.ring.shadow}',
  },
};
