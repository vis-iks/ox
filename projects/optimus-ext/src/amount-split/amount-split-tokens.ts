/** Design tokens of `ox-amount-split` (`components.oxamountsplit` in a preset), from semantic and primitive tokens only. */
export const amountSplitTokens = {
  root: { gap: '0.75rem' },
  list: { borderColor: '{content.border.color}', borderRadius: '{content.border.radius}' },
  row: { gap: '0.75rem', padding: '0.5rem 0.75rem', minHeight: '3rem' },
  name: { outColor: '{text.muted.color}' },
  part: { width: '7rem', color: '{text.color}', outColor: '{text.muted.color}' },
  field: { width: '7.5rem', sharesWidth: '8.5rem' },
  foot: { color: '{text.muted.color}', fontSize: '0.875rem' },
  colorScheme: {
    light: { foot: { problemColor: '{red.600}' } },
    dark: { foot: { problemColor: '{red.400}' } },
  },
};
