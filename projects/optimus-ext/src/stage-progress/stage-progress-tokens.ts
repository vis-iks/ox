/**
 * Design tokens of `ox-stage-progress` (`components.oxstageprogress` in a preset), from semantic and
 * primitive tokens only. The markers and the line are those of `p-stepper`; done and failed have the
 * colours of a `p-badge`.
 */
export const stageProgressTokens = {
  transitionDuration: '{transition.duration}',
  summary: { marginBottom: '0.75rem' },
  step: {
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '{content.border.radius}',
    hoverBackground: '{content.hover.background}',
    hoverColor: '{content.hover.color}',
    selectedBackground: '{highlight.background}',
    selectedColor: '{highlight.color}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '-1px', shadow: '{focus.ring.shadow}' },
  },
  row: { gap: '1.25rem' },
  marker: { size: '1.5rem', borderWidth: '2px', fontSize: '0.75rem', background: '{content.background}', borderColor: '{content.border.color}', color: '{text.muted.color}' },
  connector: { size: '2px', gap: '0.5rem', background: '{content.border.color}' },
  label: { color: '{text.color}', fontWeight: '500' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem' },
  pending: { color: '{text.muted.color}' },
  running: { color: '{primary.color}', duration: '1.2s' },
  skipped: { color: '{text.muted.color}' },
  colorScheme: {
    light: {
      succeeded: { color: '{green.500}', iconColor: '{surface.0}' },
      failed: { color: '{red.500}', iconColor: '{surface.0}', textColor: '{red.600}' },
    },
    dark: {
      succeeded: { color: '{green.400}', iconColor: '{green.950}' },
      failed: { color: '{red.400}', iconColor: '{red.950}', textColor: '{red.400}' },
    },
  },
};
