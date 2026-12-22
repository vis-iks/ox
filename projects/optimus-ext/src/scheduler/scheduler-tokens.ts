/**
 * Design tokens the scheduler's views share (`oxscheduler`): how an event is tinted by its
 * calendar's colour. Each view has them under `event` in its own set (`components.oxschedulermonth.event`, …),
 * so one view can be restyled without the others.
 */
export const schedulerTokens = {
  event: {
    background: '{content.background}',
    color: '{text.color}',
    tint: '16%',
    hoverTint: '24%',
    textTint: '35%',
    borderWidth: '3px',
    borderRadius: '3px',
    openColor: '{primary.contrast.color}',
    focusRingWidth: '2px',
  },
};
