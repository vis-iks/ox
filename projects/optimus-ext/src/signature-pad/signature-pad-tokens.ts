/** Design tokens of `ox-signature-pad` (`components.oxsignaturepad` in a preset), from semantic tokens only. */
export const signaturePadTokens = {
  root: { gap: '0.5rem' },
  surface: {
    height: '10rem',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '2px' },
  },
  compact: { height: '7rem', maxWidth: '16rem' },
  ink: { color: '{text.color}' },
  line: { color: '{text.muted.color}' },
  hint: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  actions: { gap: '0.5rem' },
};
