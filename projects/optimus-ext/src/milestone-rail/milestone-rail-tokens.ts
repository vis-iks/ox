/**
 * Design tokens of `ox-milestone-rail` (`components.oxmilestonerail` of a preset; `withOptimusExt`
 * from `optimus-ext/theme` adds them). Semantic and primitive tokens only, so one set fits
 * Aura, Lara, Nora and Material alike.
 */
export const milestoneRailTokens = {
  point: { width: '5.5rem' },
  rail: { height: '8.5rem' },
  card: { width: '8.5rem', border: { radius: '{border.radius.sm}' } },
  colorScheme: {
    light: {
      done: { color: '{green.500}' },
      on: { track: { color: '{blue.500}' } },
      at: { risk: { color: '{amber.500}' } },
      missed: { color: '{red.500}' },
      planned: { color: '{text.muted.color}' },
      today: { color: '{red.500}' },
      muted: { color: '{text.muted.color}' },
      line: { color: '{content.border.color}', past: { color: 'color-mix(in srgb, {primary.color} 60%, transparent)' } },
      lane: { border: { color: '{content.border.color}' } },
      card: {
        background: '{content.background}',
        border: { color: '{content.border.color}' },
        selected: { background: '{highlight.background}' },
      },
      focus: { ring: { color: '{primary.color}' } },
    },
    dark: {
      done: { color: '{green.400}' },
      on: { track: { color: '{blue.400}' } },
      at: { risk: { color: '{amber.400}' } },
      missed: { color: '{red.400}' },
      planned: { color: '{text.muted.color}' },
      today: { color: '{red.400}' },
      muted: { color: '{text.muted.color}' },
      line: { color: '{content.border.color}', past: { color: 'color-mix(in srgb, {primary.color} 60%, transparent)' } },
      lane: { border: { color: '{content.border.color}' } },
      card: {
        background: '{content.background}',
        border: { color: '{content.border.color}' },
        selected: { background: '{highlight.background}' },
      },
      focus: { ring: { color: '{primary.color}' } },
    },
  },
};
