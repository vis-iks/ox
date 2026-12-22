/**
 * Design tokens of `ox-empty-state` (`components.oxemptystate` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const emptyStateTokens = {
  root: { gap: '0.5rem', padding: '2rem 1rem', color: '{text.muted.color}' },
  compact: { gap: '0.625rem', padding: '0.5rem 0.75rem' },
  icon: { size: '2.5rem', fontSize: '1.125rem', compactSize: '1.75rem', compactFontSize: '0.875rem', backgroundMix: '12%' },
  title: { color: '{text.color}', fontWeight: '600' },
  text: { maxWidth: '28rem', fontSize: '0.875rem' },
  stale: { surface: '{content.background}', borderMix: '45%', backgroundMix: '10%', borderRadius: '{border.radius.md}' },
  colorScheme: {
    light: { error: { color: '{red.500}' }, warn: { color: '{amber.600}' } },
    dark: { error: { color: '{red.400}' }, warn: { color: '{amber.400}' } },
  },
};
