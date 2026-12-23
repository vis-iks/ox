/**
 * Design tokens of `p-selectbutton[oxCollapsible]` (`components.oxcollapsibleselectbutton` in a
 * preset): the select that stands in for the buttons. Its padding, arrow and colours are the
 * select's own.
 */
export const collapsibleSelectButtonTokens = {
  select: {
    /** Beside the longest choice: the select's own padding, its arrow and its borders. */
    extraWidth: 'calc({form.field.padding.x} + 2.5rem + 2px)',
  },
};
