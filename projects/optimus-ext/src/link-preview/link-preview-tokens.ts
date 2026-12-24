/**
 * Design tokens of `ox-link-preview` (`components.oxlinkpreview` in a preset), from semantic and primitive tokens
 * only. A bordered box, as Panel.
 */
export const linkPreviewTokens = {
  root: {
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    background: '{content.background}',
    color: '{content.color}',
    hoverBackground: '{content.hover.background}',
    transitionDuration: '{transition.duration}',
  },
  body: {
    padding: '0.75rem',
    gap: '0.25rem',
  },
  image: {
    size: '6rem',
    background: '{content.border.color}',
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
