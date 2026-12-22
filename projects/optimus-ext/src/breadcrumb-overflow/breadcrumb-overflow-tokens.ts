/**
 * Design tokens of `p-breadcrumb[oxOverflow]` (`components.oxbreadcrumboverflow` in a preset), from
 * semantic tokens only, so one set fits every preset, light and dark.
 */
export const breadcrumbOverflowTokens = {
  current: { minWidth: '5rem' },
  more: {
    padding: '0 0.375rem',
    color: '{text.muted.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    focusRing: { color: '{focus.ring.color}', width: '2px', offset: '1px' },
  },
};
