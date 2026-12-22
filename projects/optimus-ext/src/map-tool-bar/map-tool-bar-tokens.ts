/** Design tokens of `ox-map-tool-bar` (`components.oxmaptoolbar` in a preset), from semantic tokens only, so one set fits every preset. */
export const mapToolBarTokens = {
  card: {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.375rem 0.375rem 0.375rem 0.75rem',
    gap: '0.125rem',
  },
  row: { gap: '0.75rem' },
  icon: { color: '{primary.color}' },
  title: { fontSize: '0.8125rem' },
  button: { size: '2rem', borderRadius: '{content.border.radius}', focusRingColor: '{primary.color}' },
  hint: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
