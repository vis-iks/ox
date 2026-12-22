/** Design tokens of `ox-map-goto` (`components.oxmapgoto` in a preset), from semantic and primitive tokens only. */
export const mapGotoTokens = {
  root: { width: '18rem', gap: '0.25rem' },
  field: {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    focusBorderColor: '{primary.color}',
    borderRadius: '1.5rem',
    shadow: '{overlay.popover.shadow}',
    padding: '0.125rem 0.25rem 0.125rem 0',
    iconColor: '{text.muted.color}',
  },
  button: { size: '2rem', borderRadius: '50%' },
  list: { maxHeight: '14rem', padding: '0.25rem', borderRadius: '{content.border.radius}' },
  option: { padding: '0.375rem 0.625rem', borderRadius: '{border.radius.sm}', activeBackground: '{highlight.background}', activeColor: '{highlight.color}', detailColor: '{text.muted.color}' },
  message: { color: '{text.muted.color}', fontSize: '0.75rem', borderRadius: '1rem', errorColor: '{red.600}' },
  colorScheme: { dark: { message: { errorColor: '{red.400}' } } },
};
