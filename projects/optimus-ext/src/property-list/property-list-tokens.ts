/** Design tokens of `ox-property-list` (`components.oxpropertylist` in a preset), from semantic tokens only. */
export const propertyListTokens = {
  root: { fontSize: '0.875rem' },
  heading: { color: '{text.muted.color}', fontSize: '0.75rem', fontWeight: '600', gap: '0.75rem' },
  label: { color: '{text.muted.color}', width: '8rem', gap: '0.5rem' },
  row: { paddingY: '0.25rem', borderColor: '{content.border.color}' },
  value: { gap: '0.375rem', monoFontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', monoFontSize: '0.8125rem' },
  link: { color: '{primary.color}' },
  muted: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  chip: { gap: '0.25rem', fontSize: '0.6875rem', paddingX: '0.4375rem', lineHeight: '1.125rem' },
  copy: {
    size: '1.5rem',
    borderRadius: '{border.radius.sm}',
    color: '{text.muted.color}',
    hoverBackground: '{content.hover.background}',
    hoverColor: '{text.color}',
    opacity: '0.55',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '0' },
  },
};
