/**
 * Design tokens of `ox-stop-list` (`components.oxstoplist` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const stopListTokens = {
  root: { columnGap: '0.5rem', rowGap: '0.5rem' },
  mark: { width: '1rem', color: '{text.muted.color}', fontSize: '0.75rem', viaFontSize: '0.5rem', endFontSize: '0.875rem' },
  way: { height: '1rem', color: '{text.muted.color}' },
  action: { width: '2.5rem' },
  colorScheme: {
    light: { end: { color: '{red.500}' } },
    dark: { end: { color: '{red.400}' } },
  },
};
