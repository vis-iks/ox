/**
 * Design tokens of `ox-departures-board` (`components.oxdeparturesboard` of a preset): the cells, rows and
 * headings of Optimus's DataTable. Semantic and primitive tokens only.
 */
export const departuresBoardTokens = {
  root: { background: '{content.background}', color: '{content.color}', borderColor: '{content.border.color}', transitionDuration: '{transition.duration}' },
  header: { padding: '0.75rem 0.5rem', fontWeight: '600' },
  cell: { padding: '0.625rem 0.5rem' },
  edge: { padding: '0.5rem' },
  row: {
    hoverBackground: '{content.hover.background}',
    hoverColor: '{content.hover.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' },
  },
  time: { fontWeight: '600' },
  destination: { fontWeight: '500' },
  note: { color: '{text.muted.color}', fontSize: '0.875rem' },
  empty: { color: '{text.muted.color}', padding: '1rem' },
  colorScheme: {
    light: { cancelled: { color: '{red.600}' } },
    dark: { cancelled: { color: '{red.400}' } },
  },
};
