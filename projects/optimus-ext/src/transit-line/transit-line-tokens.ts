/**
 * The colours of the ways to travel, each a ground with the colour of what is on it. The parts that draw a
 * line or a vehicle (`ox-journey-timeline`, `ox-map-vehicles`) have the same ones among their own tokens, and
 * their tests hold them to these.
 */
export const transitModeTokens = {
  light: {
    train: { background: '{amber.400}', color: '{amber.950}' },
    metro: { background: '{red.600}', color: '{surface.0}' },
    tram: { background: '{green.700}', color: '{surface.0}' },
    bus: { background: '{blue.600}', color: '{surface.0}' },
    ferry: { background: '{cyan.700}', color: '{surface.0}' },
    plane: { background: '{sky.700}', color: '{surface.0}' },
    walk: { background: '{surface.200}', color: '{surface.700}' },
    bike: { background: '{violet.600}', color: '{surface.0}' },
    run: { background: '{orange.700}', color: '{surface.0}' },
    car: { background: '{surface.600}', color: '{surface.0}' },
    other: { background: '{surface.200}', color: '{surface.700}' },
  },
  dark: {
    train: { background: '{amber.400}', color: '{amber.950}' },
    metro: { background: '{red.400}', color: '{red.950}' },
    tram: { background: '{green.400}', color: '{green.950}' },
    bus: { background: '{blue.400}', color: '{blue.950}' },
    ferry: { background: '{cyan.400}', color: '{cyan.950}' },
    plane: { background: '{sky.400}', color: '{sky.950}' },
    walk: { background: '{surface.700}', color: '{surface.0}' },
    bike: { background: '{violet.400}', color: '{violet.950}' },
    run: { background: '{orange.400}', color: '{orange.950}' },
    car: { background: '{surface.300}', color: '{surface.950}' },
    other: { background: '{surface.700}', color: '{surface.0}' },
  },
};

/**
 * Design tokens of `ox-transit-line`, `ox-transit-time` and `ox-transit-platform`
 * (`components.oxtransitline` of a preset). Semantic and primitive tokens only, so one set fits Aura, Lara,
 * Nora and Material alike. The line and the platform have the proportions of Optimus's Tag.
 */
export const transitLineTokens = {
  root: { gap: '0.25rem', padding: '0.125rem 0.5rem 0.125rem 0.375rem', borderRadius: '{border.radius.sm}', fontSize: '0.875rem', fontWeight: '600' },
  sm: { gap: '0.25rem', padding: '0 0.375rem 0 0.25rem', fontSize: '0.75rem' },
  icon: { size: '1rem' },
  iconSm: { size: '0.875rem' },
  time: { gap: '0.25rem' },
  delay: { fontSize: '0.875rem', fontWeight: '600' },
  platform: { padding: '0 0.375rem', minWidth: '1.75rem', borderRadius: '{border.radius.sm}', fontSize: '0.875rem', fontWeight: '600', gap: '0.375rem', labelColor: '{text.muted.color}' },
  colorScheme: {
    light: {
      ...transitModeTokens.light,
      cancelled: { background: '{surface.100}', color: '{surface.600}' },
      late: { color: '{red.600}' },
      early: { color: '{green.700}' },
      platform: { background: '{surface.100}', color: '{surface.700}' },
      changed: { background: '{orange.100}', color: '{orange.700}' },
    },
    dark: {
      ...transitModeTokens.dark,
      cancelled: { background: '{surface.800}', color: '{surface.300}' },
      late: { color: '{red.400}' },
      early: { color: '{green.400}' },
      platform: { background: '{surface.800}', color: '{surface.0}' },
      changed: { background: 'color-mix(in srgb, {orange.500}, transparent 84%)', color: '{orange.300}' },
    },
  },
};
