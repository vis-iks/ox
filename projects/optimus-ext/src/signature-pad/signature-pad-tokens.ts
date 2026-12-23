/** Design tokens of `ox-signature-pad` (`components.oxsignaturepad` in a preset), from semantic tokens only. */
export const signaturePadTokens = {
  root: { gap: '0.5rem' },
  surface: {
    height: '10rem',
    background: '{form.field.background}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    borderRadius: '{form.field.border.radius}',
    transitionDuration: '{form.field.transition.duration}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '2px' },
  },
  compact: { height: '7rem', maxWidth: '16rem' },
  ink: { color: '{form.field.color}' },
  line: { color: '{form.field.border.color}' },
  hint: { color: '{form.field.placeholder.color}' },
  actions: { gap: '0.5rem' },
};
