/** Design tokens of `ox-kbd` (`components.oxkbd` in a preset), from semantic tokens only, so one set fits every preset. */
export const kbdTokens = {
  root: { gap: '0.125rem' },
  key: {
    minWidth: '1.25rem',
    padding: '0 0.3125rem',
    background: '{content.hover.background}',
    borderColor: '{content.border.color}',
    borderWidth: '1px 1px 2px 1px',
    borderRadius: '4px',
    color: '{text.color}',
    fontSize: '0.6875rem',
    lineHeight: '1.125rem',
  },
  separator: { color: '{text.muted.color}', fontSize: '0.6875rem' },
};
