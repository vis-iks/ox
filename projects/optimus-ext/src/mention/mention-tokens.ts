/**
 * Design tokens of `ox-mention` (`components.oxmention` of a preset; `withOptimusExt` from
 * `optimus-ext/theme` adds them). The suggestion list uses the same semantic tokens as
 * Optimus's AutoComplete and Select panels, so it matches them under every preset, light and dark.
 */
export const mentionTokens = {
  overlay: {
    background: '{overlay.select.background}',
    borderColor: '{overlay.select.border.color}',
    borderRadius: '{overlay.select.border.radius}',
    color: '{overlay.select.color}',
    shadow: '{overlay.select.shadow}',
    maxHeight: '16rem',
    maxWidth: '20rem',
  },
  list: { padding: '{list.padding}', gap: '{list.gap}' },
  option: {
    padding: '{list.option.padding}',
    borderRadius: '{list.option.border.radius}',
    color: '{list.option.color}',
    focusBackground: '{list.option.focus.background}',
    focusColor: '{list.option.focus.color}',
    gap: '0.5rem',
  },
  label: { fontWeight: '600' },
  description: { color: '{text.muted.color}', fontSize: '0.75rem' },
};
