/**
 * Design tokens of `ox-disruption-banner` (`components.oxdisruptionbanner` of a preset): the box, the
 * colours and the sizes of Optimus's Message. Semantic and primitive tokens only.
 */
export const disruptionBannerTokens = {
  root: { borderRadius: '{content.border.radius}', borderWidth: '1px', padding: '0.5rem 0.75rem', gap: '0.5rem', transitionDuration: '{transition.duration}' },
  icon: { size: '1rem' },
  title: { fontWeight: '500' },
  detail: { fontSize: '0.875rem' },
  more: {
    fontSize: '0.875rem',
    fontWeight: '500',
    borderRadius: '{border.radius.sm}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
  },
  colorScheme: {
    light: {
      info: { background: 'color-mix(in srgb, {sky.50}, transparent 5%)', borderColor: '{sky.200}', color: '{sky.700}' },
      warn: { background: 'color-mix(in srgb, {orange.50}, transparent 5%)', borderColor: '{orange.200}', color: '{orange.700}' },
      danger: { background: 'color-mix(in srgb, {red.50}, transparent 5%)', borderColor: '{red.200}', color: '{red.700}' },
    },
    dark: {
      info: { background: 'color-mix(in srgb, {sky.500}, transparent 84%)', borderColor: 'color-mix(in srgb, {sky.700}, transparent 64%)', color: '{sky.300}' },
      warn: { background: 'color-mix(in srgb, {orange.500}, transparent 84%)', borderColor: 'color-mix(in srgb, {orange.700}, transparent 64%)', color: '{orange.300}' },
      danger: { background: 'color-mix(in srgb, {red.500}, transparent 84%)', borderColor: 'color-mix(in srgb, {red.700}, transparent 64%)', color: '{red.300}' },
    },
  },
};
