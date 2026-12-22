/** Design tokens of `ox-mini-month` (`components.oxminimonth` in a preset), from semantic and primitive tokens only. */
export const miniMonthTokens = {
  root: { maxWidth: '14rem' },
  title: { fontSize: '0.8125rem', color: '{text.color}' },
  nav: { size: '2rem', color: '{text.muted.color}', hoverBackground: '{content.hover.background}' },
  weekday: { fontSize: '0.6875rem', color: '{text.muted.color}' },
  day: {
    size: '1.75rem',
    fontSize: '0.75rem',
    color: '{text.color}',
    outsideColor: '{text.muted.color}',
    hoverBackground: '{content.hover.background}',
    todayColor: '{primary.color}',
    selectedBackground: '{primary.color}',
    selectedColor: '{primary.contrast.color}',
    disabledOpacity: '0.35',
  },
  band: { tint: '8%' },
};
