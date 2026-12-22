/**
 * Design tokens of `ox-action-bar` (`components.oxactionbar` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only, so one set fits every
 * preset, light and dark.
 */
export const actionBarTokens = {
  root: { gap: '0.25rem' },
  divider: { width: '1px', height: '1.25rem', color: '{content.border.color}' },
  disabled: {
    borderRadius: '{border.radius.md}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px' },
  },
  colorScheme: {
    light: { danger: { color: '{red.600}' } },
    dark: { danger: { color: '{red.400}' } },
  },
};
