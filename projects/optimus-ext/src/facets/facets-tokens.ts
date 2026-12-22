/** Design tokens of `ox-facets` (`components.oxfacets` in a preset), from semantic tokens only. */
export const facetsTokens = {
  root: { gap: '0.75rem' },
  group: { borderWidth: '0', borderColor: '{content.border.color}', paddingTop: '0' },
  head: { fontSize: '0.8125rem', padding: '0', gap: '0.25rem' },
  body: { padding: '0' },
  toggle: { color: '{text.color}', fontWeight: '600', focusRing: { color: '{primary.color}' } },
  chevron: { color: '{text.muted.color}' },
  badge: { background: '{primary.color}', color: '{primary.contrast.color}' },
  item: { paddingY: '0.125rem', emptyOpacity: '0.6' },
  label: { fontSize: '0.875rem' },
  count: { color: '{text.muted.color}', fontSize: '0.8125rem' },
};
