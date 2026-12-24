/**
 * Design tokens of `ox-status-checks` (`components.oxstatuschecks` in a preset), from semantic and primitive tokens
 * only. A Panel with rows of a DataTable.
 */
export const statusChecksTokens = {
  root: {
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    background: '{content.background}',
    color: '{content.color}',
    transitionDuration: '{transition.duration}',
  },
  header: {
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    hoverBackground: '{content.hover.background}',
    fontWeight: '600',
    iconSize: '1.25rem',
  },
  check: {
    gap: '0.75rem',
    padding: '0.5rem 1rem',
  },
  detail: {
    color: '{text.muted.color}',
    fontSize: '0.875rem',
  },
  link: {
    color: '{primary.color}',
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
