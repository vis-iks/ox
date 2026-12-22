/** Design tokens of `ox-filter-builder` (`components.oxfilterbuilder` in a preset), from semantic tokens only. */
export const filterBuilderTokens = {
  root: { gap: '0.5rem' },
  group: { gap: '0.375rem' },
  nested: {
    padding: '0.5rem',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    accent: { color: '{primary.color}', mix: '60%' },
  },
  row: { gap: '0.375rem' },
  label: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  footer: { borderColor: '{content.border.color}' },
  dirty: { color: '{primary.color}' },
};
