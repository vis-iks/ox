/**
 * Design tokens of `ox-transcript`, in the shape of an Optimus component's (`components.oxtranscript`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic tokens only, which already differ per colour scheme, so one set fits Aura, Lara, Nora
 * and Material, light and dark.
 */
export const transcriptTokens = {
  root: { gap: '0.75rem' },
  row: {
    gap: '0.5rem',
    padding: '0.3125rem 0.5rem',
    borderRadius: '{content.border.radius}',
    color: '{text.muted.color}',
    hover: { background: '{content.hover.background}' },
  },
  time: { width: '3.25rem', color: '{text.muted.color}', fontSize: '0.8125rem' },
  chapter: { color: '{text.color}', fontWeight: '600', current: { color: '{primary.color}' } },
  current: { background: '{highlight.background}', color: '{highlight.color}' },
  empty: { color: '{text.muted.color}' },
  focus: { ring: { width: '2px', style: 'solid', color: '{focus.ring.color}', offset: '-2px' } },
};
