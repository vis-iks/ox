/**
 * Design tokens of `ox-card-stack` (`components.oxcardstack` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). They point at semantic and primitive tokens only, so one
 * set fits Aura, Lara, Nora and Material alike.
 */
export const cardStackTokens = {
  root: { minHeight: '24rem', borderRadius: '{border.radius.xl}', gap: '8px' },
  card: {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{border.radius.xl}',
    shadow: '0 6px 20px rgb(0 0 0 / 12%)',
    transitionDuration: '0.26s',
  },
  stamp: {
    padding: '0.125rem 0.625rem',
    borderWidth: '3px',
    borderRadius: '6px',
    fontSize: '1.75rem',
    fontWeight: '800',
    letterSpacing: '0.06em',
  },
  empty: { borderColor: '{content.border.color}', color: '{text.muted.color}' },
  colorScheme: {
    light: {
      like: { color: '{green.600}' },
      nope: { color: '{red.600}' },
      super: { color: '{blue.600}' },
    },
    dark: {
      like: { color: '{green.400}' },
      nope: { color: '{red.400}' },
      super: { color: '{blue.400}' },
    },
  },
};
