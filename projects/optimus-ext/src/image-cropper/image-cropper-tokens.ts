/**
 * Design tokens of `ox-image-cropper` (`components.oximagecropper` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const imageCropperTokens = {
  root: { gap: '0.5rem' },
  view: { background: '{content.hover.background}', borderRadius: '{content.border.radius}', focusRing: { color: '{focus.ring.color}' } },
  mask: { background: '{content.background}', opacity: '70%', borderColor: '{content.border.color}' },
  zoom: { color: '{text.muted.color}', fontSize: '0.875rem', gap: '0.5rem' },
};
