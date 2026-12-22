/** Design tokens of `ox-settings-layout` and `ox-setting-row` (`components.oxsettingslayout` in a preset), from semantic tokens only. */
export const settingsLayoutTokens = {
  nav: {
    width: '14rem',
    padding: '1rem 0.75rem',
    gap: '1rem',
    maxHeight: '38vh',
    background: 'color-mix(in srgb, {content.background} 96%, {text.color})',
    borderColor: '{content.border.color}',
  },
  group: { gap: '0.125rem', labelColor: '{text.muted.color}', labelFontSize: '0.6875rem' },
  item: {
    minHeight: '1.875rem',
    gap: '0.5rem',
    padding: '0 0.5rem',
    borderRadius: '{content.border.radius}',
    color: '{text.color}',
    fontSize: '0.875rem',
    hoverBackground: 'color-mix(in srgb, {text.color} 6%, transparent)',
    activeBackground: '{content.background}',
    activeBorderColor: '{content.border.color}',
    activeShadow: '0 1px 2px color-mix(in srgb, {text.color} 10%, transparent)',
    focusRingColor: '{primary.color}',
  },
  header: { minHeight: '3rem', padding: '0 1.5rem', gap: '0.75rem', borderColor: '{content.border.color}' },
  body: { padding: '0.5rem 1.5rem 1.5rem' },
  narrow: { paddingInline: '1rem' },
  row: {
    padding: '0.875rem 0',
    gap: '1.5rem',
    borderColor: '{content.border.color}',
    titleFontSize: '0.875rem',
    descriptionColor: '{text.muted.color}',
    descriptionFontSize: '0.8125rem',
    controlWidth: '18rem'
  },
};
