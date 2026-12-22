/** Design tokens of `p-tablist[oxDocTabs]` and `p-tab[oxDocTab]` (`components.oxdoctabs` in a preset). Semantic tokens only, so one set fits every preset and both colour schemes. */
export const docTabsTokens = {
  tab: { gap: '0.375rem', maxWidth: '14rem', paddingY: '0.375rem', paddingStart: '0.75rem', paddingEnd: '0.375rem', fontSize: '0.8125rem' },
  dirty: { size: '0.4375rem', background: '{text.color}' },
  close: { size: '1.25rem', borderRadius: '{border.radius.sm}', fontSize: '0.6875rem', opacity: '0.55', hover: { background: '{content.hover.background}' } },
  drag: { placeholder: { opacity: '0.4' }, preview: { background: '{content.background}', shadow: '{overlay.popover.shadow}' } },
};
