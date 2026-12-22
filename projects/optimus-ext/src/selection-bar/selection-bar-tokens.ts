/**
 * Design tokens of `ox-selection-bar` (`components.oxselectionbar` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). Semantic and primitive tokens only; the bar is a tint of
 * the primary colour over the content background, so it reads in light and dark.
 */
export const selectionBarTokens = {
  root: {
    gap: '0.5rem',
    padding: '0.25rem 0.5rem',
    borderRadius: '{content.border.radius}',
    borderColor: '{primary.color}',
    borderMix: '35%',
    background: '{primary.color}',
    backgroundMix: '9%',
    surface: '{content.background}',
  },
  count: { fontWeight: '600' },
  floating: {
    inset: '1.5rem',
    padding: '0.375rem 0.75rem',
    borderRadius: '999px',
    borderColor: '{content.border.color}',
    background: '{content.background}',
    shadow: '{overlay.popover.shadow}',
    zIndex: '5',
    duration: '300ms',
  },
};
