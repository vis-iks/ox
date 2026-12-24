/**
 * Design tokens of `ox-live-status` (`components.oxlivestatus` in a preset), from semantic and primitive tokens
 * only. The bar is a ProgressBar in parts, as MeterGroup draws them.
 */
export const liveStatusTokens = {
  root: {
    gap: '1rem',
    color: '{content.color}',
  },
  heading: {
    fontSize: '1.25rem',
    fontWeight: '600',
  },
  detail: {
    color: '{text.muted.color}',
  },
  bar: {
    height: '0.375rem',
    gap: '0.25rem',
    borderRadius: '{content.border.radius}',
    background: '{content.border.color}',
    valueBackground: '{primary.color}',
    transitionDuration: '0.4s',
  },
};
