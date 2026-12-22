/**
 * Design tokens of `ox-date-scrubber`, in the shape of an Optimus component's
 * (`components.oxdatescrubber` of a preset; `withOptimusExt` from `optimus-ext/theme` adds
 * them). They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material alike,
 * light and dark: no `colorScheme` is needed.
 */
export const dateScrubberTokens = {
  root: { width: '3.25rem', gap: '0.75rem' },
  dot: { size: '0.25rem', color: '{text.muted.color}', opacity: '0.45', offset: '0.5rem' },
  year: { color: '{text.muted.color}', fontSize: '0.6875rem', offset: '1rem' },
  now: { color: '{primary.color}', width: '0.875rem', height: '2px' },
  bubble: {
    background: '{primary.color}',
    color: '{primary.contrast.color}',
    padding: '0.25rem 0.5rem',
    borderRadius: '{border.radius.sm}',
    fontSize: '0.75rem',
  },
  focusRing: { width: '2px', offset: '2px', color: '{primary.color}', borderRadius: '{border.radius.sm}' },
};
