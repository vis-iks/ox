/**
 * The CSS of an event tinted by its calendar's colour (`--hue`, set on the element), shared by the
 * views so they look alike: a soft fill, a coloured edge, text mixed from the colour and the text
 * colour, solid when open. `name` is the view's component name (`oxschedulermonth`), whose `event`
 * tokens it reads (`schedulerTokens.event`).
 */
export function schedulerEventStyle(name: string): string {
  const dt = (token: string): string => `dt('${name}.event.${token}')`;
  return `
  .ox-scheduler-event {
    --hue: var(--p-primary-color);
    background: color-mix(in srgb, var(--hue) ${dt('tint')}, ${dt('background')});
    border-left: ${dt('borderWidth')} solid var(--hue);
    color: color-mix(in srgb, var(--hue) ${dt('textTint')}, ${dt('color')});
    text-decoration: none;
    border-radius: ${dt('borderRadius')};
    overflow: hidden;
  }
  .ox-scheduler-event:hover { background: color-mix(in srgb, var(--hue) ${dt('hoverTint')}, ${dt('background')}); }
  .ox-scheduler-event:focus-visible { outline: ${dt('focusRingWidth')} solid var(--hue); outline-offset: 1px; }
  .ox-scheduler-event.ox-scheduler-event-open { background: var(--hue); color: ${dt('openColor')}; }
`;
}
