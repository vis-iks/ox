/**
 * Design tokens of `ox-journey-timeline` (`components.oxjourneytimeline` of a preset). Semantic and primitive
 * tokens only, so one set fits Aura, Lara, Nora and Material alike. The markers and the connector are those of
 * Optimus's Timeline, a ride's connector twice as wide in the colour of its line: the grounds of `transitModeTokens`
 * (`optimus-ext/transit-line`), written out since the docs read this file by itself.
 */
export const journeyTimelineTokens = {
  root: { color: '{content.color}', columnGap: '0.75rem' },
  summary: { padding: '0 0 1rem', gap: '0.75rem 1rem', fontSize: '1.5rem', labelColor: '{text.muted.color}', labelFontSize: '0.875rem' },
  stop: { paddingY: '0.5rem', fontWeight: '600', borderColor: '{content.border.color}' },
  marker: { size: '0.875rem', borderWidth: '3px', borderRadius: '50%', background: '{content.background}', viaWidth: '0.875rem', viaHeight: '2px' },
  connector: { size: '4px', color: '{content.border.color}', ownSize: '2px' },
  body: { padding: '1rem 0', gap: '0.25rem' },
  aside: { iconColor: '{text.muted.color}', iconSize: '1.5rem' },
  meta: { color: '{text.muted.color}', fontSize: '0.875rem' },
  row: { hoverBackground: '{content.hover.background}', borderRadius: '{content.border.radius}' },
  facts: { gap: '0.25rem 1.5rem' },
  amenity: { size: '2.25rem', borderRadius: '{border.radius.sm}', background: '{content.hover.background}', color: '{text.color}' },
  passed: { color: '{text.muted.color}' },
  next: { color: '{primary.color}' },
  toggle: {
    color: '{text.muted.color}',
    transitionDuration: '{transition.duration}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
  },
  colorScheme: {
    light: {
      colored: { mixColor: '{surface.950}', mixAmount: '0%' },
      train: { background: '{amber.400}' },
      metro: { background: '{red.600}' },
      tram: { background: '{green.700}' },
      bus: { background: '{blue.600}' },
      ferry: { background: '{cyan.700}' },
      plane: { background: '{sky.700}' },
      walk: { background: '{surface.200}' },
      bike: { background: '{violet.600}' },
      run: { background: '{orange.700}' },
      car: { background: '{surface.600}' },
      other: { background: '{surface.200}' },
      cancelled: { color: '{red.600}' },
      alert: { color: '{orange.700}' },
    },
    dark: {
      colored: { mixColor: '{surface.0}', mixAmount: '35%' },
      train: { background: '{amber.400}' },
      metro: { background: '{red.400}' },
      tram: { background: '{green.400}' },
      bus: { background: '{blue.400}' },
      ferry: { background: '{cyan.400}' },
      plane: { background: '{sky.400}' },
      walk: { background: '{surface.700}' },
      bike: { background: '{violet.400}' },
      run: { background: '{orange.400}' },
      car: { background: '{surface.300}' },
      other: { background: '{surface.700}' },
      cancelled: { color: '{red.400}' },
      alert: { color: '{orange.400}' },
    },
  },
};
