/**
 * Design tokens of `ox-json-tree` (`components.oxjsontree` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only, so one set fits
 * Aura, Lara, Nora and Material alike.
 */
export const jsonTreeTokens = {
  bar: { gap: '0.25rem' },
  status: { font: { size: '0.75rem' } },
  type: { font: { size: '0.6875rem' } },
  tree: {
    padding: '0.25rem 0',
    font: { family: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', size: '0.8125rem' },
    border: { radius: '{content.border.radius}' },
  },
  line: { gap: '0.3rem', padding: '0.5rem' },
  focus: { ring: { width: '2px', style: 'solid' } },
  colorScheme: {
    light: {
      tree: { background: '{surface.50}', color: '{content.color}', border: { color: '{content.border.color}' } },
      muted: { color: '{text.muted.color}' },
      key: { color: '{primary.color}' },
      string: { color: '{green.700}' },
      number: { color: '{blue.700}' },
      boolean: { color: '{purple.700}' },
      line: {
        hover: { background: '{surface.100}' },
        active: { background: '{highlight.background}', color: '{highlight.color}' },
      },
      focus: { ring: { color: '{focus.ring.color}' } },
    },
    dark: {
      tree: { background: '{surface.900}', color: '{content.color}', border: { color: '{content.border.color}' } },
      muted: { color: '{text.muted.color}' },
      key: { color: '{primary.color}' },
      string: { color: '{green.300}' },
      number: { color: '{blue.300}' },
      boolean: { color: '{purple.300}' },
      line: {
        hover: { background: '{surface.800}' },
        active: { background: '{highlight.background}', color: '{highlight.color}' },
      },
      focus: { ring: { color: '{focus.ring.color}' } },
    },
  },
};
