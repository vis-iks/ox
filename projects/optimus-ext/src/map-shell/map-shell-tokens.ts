/** Design tokens of `ox-map-shell` (`components.oxmapshell` in a preset), from semantic and primitive tokens only. */
export const mapShellTokens = {
  root: { height: '100%', background: '{content.hover.background}', color: '{text.color}', borderColor: '{content.border.color}', focusRingColor: '{primary.color}' },
  rail: { width: '2.75rem', labelWidth: '5.25rem', labelFontSize: '0.75rem', padding: '0.5rem 0', background: '{content.background}', activeBackground: '{highlight.background}', activeColor: '{highlight.color}' },
  sidebar: { width: '23rem' },
  badge: { background: '{primary.color}', color: '{primary.contrast.color}', fontSize: '0.625rem' },
  top: { inset: '0.75rem', gap: '0.5rem' },
  edge: { width: '1.25rem', height: '3.5rem', borderRadius: '{content.border.radius}', background: '{content.background}', color: '{text.muted.color}', hoverColor: '{primary.color}', duration: '0.25s' },
  status: { padding: '0.25rem 0.75rem', gap: '1rem', fontSize: '0.8125rem', background: '{content.background}' },
};
