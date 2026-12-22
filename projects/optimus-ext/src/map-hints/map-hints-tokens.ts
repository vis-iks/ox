/** Design tokens of `ox-map-hints` (`components.oxmaphints` in a preset), from semantic and primitive tokens only. */
export const mapHintsTokens = {
  root: { gap: '0.25rem' },
  hint: {
    padding: '0.25rem 0.75rem',
    gap: '0.375rem',
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '1rem',
    shadow: '{overlay.popover.shadow}',
    fontSize: '0.8125rem',
  },
  info: { iconColor: '{primary.color}' },
  colorScheme: {
    light: { warn: { borderColor: '{amber.500}', iconColor: '{amber.700}' } },
    dark: { warn: { borderColor: '{amber.400}', iconColor: '{amber.400}' } },
  },
};
