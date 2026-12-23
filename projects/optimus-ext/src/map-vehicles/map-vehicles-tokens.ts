/**
 * Design tokens of `ox-map-vehicles` (`components.oxmapvehicles` of a preset). The map's canvas reads them as
 * CSS variables (`--p-oxmapvehicles-train-background`). The colours are `transitModeTokens`
 * (`optimus-ext/transit-line`), written out since the docs read this file by itself. Semantic and primitive tokens only.
 */
export const mapVehiclesTokens = {
  ring: { color: '{primary.color}' },
  item: { padding: '0.25rem 0.5rem' },
  colorScheme: {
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
  },
};
