/** Design tokens of `ox-word-bank` (`components.oxwordbank` in a preset), from semantic and primitive colour tokens only. */
export const wordBankTokens = {
  root: { gap: '1.25rem' },
  line: {
    gap: '0.5rem',
    ruleColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    successColor: '{green.500}',
    dangerColor: '{red.500}',
  },
  bank: { gap: '0.5rem' },
  tile: {
    height: '2.5rem',
    padding: '0 0.875rem',
    background: '{content.background}',
    hoverBackground: '{content.hover.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    fontSize: '1rem',
    shadowColor: '{text.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '2px' },
  },
  empty: { color: '{text.muted.color}', fontSize: '0.875rem' },
};
