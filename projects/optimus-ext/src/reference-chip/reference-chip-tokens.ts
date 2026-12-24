/**
 * Design tokens of `oxReferenceChip` (`components.oxreferencechip` in a preset), from semantic and primitive tokens
 * only. A small Chip that is a link.
 */
export const referenceChipTokens = {
  root: {
    gap: '0.25rem',
    padding: '0 0.375rem',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    background: '{content.background}',
    color: '{content.color}',
    hoverBackground: '{content.hover.background}',
    transitionDuration: '{transition.duration}',
  },
  number: {
    color: '{text.muted.color}',
  },
  colorScheme: {
    light: {
      icon: {
        success: '{green.600}',
        info: '{sky.600}',
        warn: '{orange.600}',
        danger: '{red.600}',
        secondary: '{text.muted.color}',
      },
    },
    dark: {
      icon: {
        success: '{green.400}',
        info: '{sky.400}',
        warn: '{orange.400}',
        danger: '{red.400}',
        secondary: '{text.muted.color}',
      },
    },
  },
  focusRing: {
    width: '{focus.ring.width}',
    style: '{focus.ring.style}',
    color: '{focus.ring.color}',
    offset: '{focus.ring.offset}',
    shadow: '{focus.ring.shadow}',
  },
};
