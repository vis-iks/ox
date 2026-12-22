/** Design tokens of `ox-pan-zoom-minimap` (`components.oxpanzoomminimap` in a preset), from semantic and primitive tokens only. */
export const panZoomMinimapTokens = {
  root: {
    width: '160px',
    height: '100px',
    narrowWidth: '104px',
    narrowHeight: '65px',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    shadow: '{overlay.popover.shadow}',
  },
  item: { color: '{text.muted.color}', opacity: '0.55' },
  frame: { background: 'color-mix(in srgb, {primary.color} 10%, transparent)', borderColor: '{primary.color}' },
};
