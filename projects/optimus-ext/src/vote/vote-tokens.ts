/**
 * Design tokens of `ox-vote` (`components.oxvote` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only.
 */
export const voteTokens = {
  root: { gap: '0.125rem', minWidth: '2.5rem', borderRadius: '{border.radius.md}' },
  horizontal: { padding: '0 0.125rem', borderRadius: '999px', background: '{content.hover.background}' },
  button: {
    size: '1.75rem',
    iconSize: '0.875rem',
    borderRadius: '{border.radius.md}',
    color: '{text.muted.color}',
    hoverColor: '{text.color}',
    hoverBackground: '{content.hover.background}',
    disabledOpacity: '0.5',
    up: { activeColor: '{primary.color}' },
    down: { activeColor: '{red.500}' },
    activeBackgroundMix: '14%',
  },
  score: { minWidth: '1.75rem', fontSize: '0.8125rem', fontWeight: '650' },
};
