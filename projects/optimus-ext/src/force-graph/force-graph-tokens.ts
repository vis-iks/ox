/** Design tokens of `ox-force-graph` (`components.oxforcegraph` in a preset), from semantic and primitive tokens only. */
export const forceGraphTokens = {
  root: { minHeight: '14rem' },
  state: { padding: '0.75rem', color: '{text.muted.color}' },
  legend: { paddingY: '0.25rem', paddingX: '0.5rem', gap: '0.25rem 0.375rem', borderColor: '{content.border.color}', color: '{text.muted.color}', fontSize: '0.75rem' },
  summary: { color: '{text.color}' },
  group: {
    paddingY: '0.125rem',
    paddingX: '0.5rem',
    borderColor: '{content.border.color}',
    borderRadius: '{border.radius.sm}',
    background: '{content.background}',
    color: '{text.color}',
    hoverBackground: '{content.hover.background}',
    focusRingColor: '{primary.color}',
  },
  canvas: { background: '{content.background}', minHeight: '12rem' },
  link: { color: 'color-mix(in srgb, {text.muted.color} 65%, transparent)', width: '1.5', activeColor: '{primary.color}', activeWidth: '3', labelColor: '{text.muted.color}', labelFontSize: '9px' },
  node: { captionColor: '{text.color}', captionFontSize: '10.5px', activeColor: '{primary.color}', pinColor: '{text.color}', iconColor: '{text.color}' },
  dim: { opacity: '0.25' },
};
