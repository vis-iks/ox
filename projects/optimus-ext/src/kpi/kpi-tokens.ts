/**
 * Design tokens of `ox-kpi` (`components.oxkpi` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const kpiTokens = {
  root: {
    gap: '0.25rem',
    padding: '0.625rem 0.75rem',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    background: '{content.background}',
    color: '{text.color}',
  },
  label: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  value: { fontSize: '1.5rem', fontWeight: '600' },
  muted: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  delta: { fontSize: '0.8125rem', neutralColor: '{text.color}' },
  trend: { height: '1.75rem' },
  colorScheme: {
    light: { good: { color: '{green.700}' }, bad: { color: '{red.700}' } },
    dark: { good: { color: '{green.400}' }, bad: { color: '{red.400}' } },
  },
};
