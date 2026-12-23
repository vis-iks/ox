/** Design tokens of `ox-map-callout` (`components.oxmapcallout` in a preset): those of Optimus's popover. */
export const mapCalloutTokens = {
  root: {
    background: '{overlay.popover.background}',
    color: '{overlay.popover.color}',
    borderColor: '{overlay.popover.border.color}',
    borderRadius: '{overlay.popover.border.radius}',
    shadow: '{overlay.popover.shadow}',
    maxWidth: '18rem',
  },
  body: { padding: '{overlay.popover.padding}' },
  accent: { color: '{primary.color}', width: '2px' },
  bubble: { borderRadius: '1rem' },
};
