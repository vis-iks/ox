/** Design tokens of `ox-tool-rail` (`components.oxtoolrail` in a preset), from semantic tokens only. */
export const toolRailTokens = {
  root: { gap: '0.125rem' },
  card: {
    padding: '0.25rem',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
  },
  button: { size: '2rem', activeBackground: '{highlight.background}', activeColor: '{highlight.color}' },
  divider: { color: '{content.border.color}', length: '1.25rem', margin: '0.125rem' },
};
