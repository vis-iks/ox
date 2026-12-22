/** Design tokens of `ox-diff` (`components.oxdiff` in a preset), from semantic tokens and palette colours. */
export const diffTokens = {
  root: { gap: '0.375rem' },
  bar: { gap: '0.5rem' },
  stats: { gap: '0.75rem', fontSize: '0.8125rem' },
  added: { color: 'color-mix(in srgb, {green.600} 80%, {text.color})', background: 'color-mix(in srgb, {green.500} 14%, transparent)', highlight: 'color-mix(in srgb, {green.500} 32%, transparent)' },
  removed: { color: 'color-mix(in srgb, {red.600} 80%, {text.color})', background: 'color-mix(in srgb, {red.500} 14%, transparent)', highlight: 'color-mix(in srgb, {red.500} 32%, transparent)' },
  empty: { background: 'color-mix(in srgb, {text.color} 4%, transparent)' },
  identical: { color: '{text.muted.color}', fontSize: '0.8125rem' },
  table: {
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    background: '{content.background}',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: '0.8125rem',
    lineHeight: '1.55',
  },
  head: { fontWeight: '600', padding: '0.25rem 0.5rem' },
  no: { width: '3rem', narrowWidth: '2.25rem', color: '{text.muted.color}' },
  fold: {
    background: 'color-mix(in srgb, {primary.color} 8%, transparent)',
    color: '{text.muted.color}',
    hoverColor: '{text.color}',
    fontSize: '0.75rem',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-2px' },
  },
  plus: { background: '{primary.color}', color: '{primary.contrast.color}', size: '1.125rem', borderRadius: '{border.radius.sm}' },
  note: { background: '{content.background}', padding: '0.5rem 0.75rem', fontSize: '0.875rem' },
};
