/** Design tokens of `ox-map-tool-bar` (`components.oxmaptoolbar` in a preset), from semantic tokens only, so one set fits every preset. */
export const mapToolBarTokens = {
  card: {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.375rem 0.375rem 0.375rem 0.75rem',
  },
  row: { gap: '0.75rem' },
  heading: { gap: '0.125rem' },
  icon: { color: '{text.muted.color}' },
  title: { fontSize: '0.875rem', fontWeight: '600' },
  button: { size: '2rem' },
  hint: { color: '{text.muted.color}', fontSize: '0.875rem' },
};
