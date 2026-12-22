/** Design tokens of `oxPaneBar` and `oxPageToolbar` (`components.oxpagebar` in a preset), from semantic and primitive tokens only. */
export const pageBarTokens = {
  root: { gap: '0.5rem 0.75rem', borderColor: '{content.border.color}' },
  /** The bar over a pane. */
  pane: { minHeight: '2.5rem', padding: '0.375rem 0.75rem' },
  /** The bar over a page's body. */
  toolbar: { minHeight: '3.1875rem', padding: '0.5rem 1rem', fadeSize: '1.25rem' },
  title: { fontSize: '0.9375rem', fontWeight: '600' },
  icon: { color: '{text.muted.color}' },
  count: { padding: '0.125rem 0.4rem', borderRadius: '{border.radius.sm}', background: '{content.hover.background}', color: '{text.muted.color}' },
  note: { color: '{text.muted.color}', fontSize: '0.75rem' },
  actions: { gap: '0.5rem' },
  search: { width: '20rem', narrowWidth: 'min(14rem, 62vw)' },
};
