/**
 * Design tokens of `ox-item-picker` (`components.oxitempicker` in a preset), from semantic and primitive tokens
 * only. The panel is a Popover and the list a Listbox; these are what is inside an option.
 */
export const itemPickerTokens = {
  root: {
    width: '18rem',
    gap: '0.5rem',
  },
  value: {
    padding: '0.25rem 0.375rem',
  },
  detail: {
    color: '{text.muted.color}',
    fontSize: '0.875rem',
  },
  dot: {
    size: '0.75rem',
  },
  footer: {
    borderColor: '{content.border.color}',
    padding: '0.5rem',
  },
};
