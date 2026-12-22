/** Design tokens of `ox-tree` (`components.oxtree` in a preset), from semantic and primitive tokens only. */
export const treeTokens = {
  root: { gap: '0.5rem' },
  row: {
    /** How far each level is set in. */
    indent: '1rem',
    gap: '0.375rem',
    minHeight: '1.75rem',
    paddingY: '0.375rem',
    paddingStart: '0.25rem',
    paddingEnd: '0.5rem',
    borderRadius: '{border.radius.sm}',
    color: '{text.color}',
    hoverBackground: '{content.hover.background}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    disabledOpacity: '0.55',
    focusRingColor: '{primary.color}',
  },
  toggle: { size: '1rem', fontSize: '1rem', color: '{text.muted.color}' },
  icon: { color: '{text.muted.color}', fontSize: '0.875rem' },
  image: { size: '1.125rem', ringColor: '{content.border.color}' },
  badge: { borderColor: '{content.border.color}', borderRadius: '{border.radius.sm}', color: '{text.muted.color}', fontSize: '0.6875rem' },
  count: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  note: { color: '{text.muted.color}', padding: '0.5rem' },
  /** The line or the frame where a dragged node lands. */
  drop: { color: '{primary.color}', lineWidth: '2px' },
  preview: {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{border.radius.sm}',
    color: '{text.color}',
    fontSize: '0.8125rem',
    iconSize: '0.75rem',
    shadow: '{overlay.popover.shadow}',
  },
};
