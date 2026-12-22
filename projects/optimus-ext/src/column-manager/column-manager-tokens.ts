/** Design tokens of `ox-column-manager` (`components.oxcolumnmanager` in a preset), from semantic tokens only. */
export const columnManagerTokens = {
  root: { gap: '0.5rem', minWidth: '15rem' },
  list: { gap: '0.125rem', maxHeight: '20rem' },
  item: { gap: '0.5rem', padding: '0.125rem 0', borderRadius: '{content.border.radius}', draggingBackground: '{content.background}', draggingShadow: '{overlay.popover.shadow}' },
  handle: { color: '{text.muted.color}', hoverColor: '{text.color}' },
  /** The size of the round move buttons. */
  action: { size: '2rem' },
};
