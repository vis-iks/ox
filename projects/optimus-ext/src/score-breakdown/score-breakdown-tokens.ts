/**
 * Design tokens of `ox-score-breakdown`, in the shape of an Optimus component's
 * (`components.oxscorebreakdown` of a preset; `withOptimusExt` from `optimus-ext/theme`
 * adds them). They point at semantic and primitive tokens only.
 */
export const scoreBreakdownTokens = {
  root: { gap: '0.75rem' },
  header: { gap: '0.625rem' },
  score: {
    size: '2.5rem',
    padding: '0.25rem',
    borderRadius: '0.5rem 0.5rem 0.5rem 0',
    background: '{primary.color}',
    color: '{primary.contrast.color}',
    fontSize: '1.0625rem',
    fontWeight: '700',
  },
  label: { fontWeight: '700' },
  caption: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  list: { gap: '0.625rem 1.5rem', column: { min: { width: '13rem' } } },
  item: { gap: '0.25rem', fontSize: '0.8125rem' },
  value: { fontWeight: '600' },
  bar: { height: '0.5rem', borderRadius: '999px', background: '{content.border.color}' },
  fill: {
    background: '{primary.color}',
    top: { background: '{green.500}' },
  },
};
