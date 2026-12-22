/**
 * Design tokens of `ox-level-meter`, in the shape of an Optimus component's (`components.oxlevelmeter`
 * of a preset; `withOptimusExt` from `optimus-ext/theme` adds them). They point at
 * semantic tokens only, so one set fits Aura, Lara, Nora and Material alike.
 */
export const levelMeterTokens = {
  root: { height: '0.5rem', gap: '2px' },
  segment: { minWidth: '0.25rem', borderRadius: '1px', transitionDuration: '60ms' },
  dots: { size: '1rem', gap: '0.125rem', width: '0.1875rem', borderRadius: '999px', transitionDuration: '80ms' },
  colorScheme: {
    light: {
      segment: { background: '{content.border.color}', litBackground: '{primary.color}', mutedBackground: '{content.border.color}' },
    },
    dark: {
      segment: { background: '{content.border.color}', litBackground: '{primary.color}', mutedBackground: '{content.border.color}' },
    },
  },
};
