/**
 * Design tokens of `ox-new-items-pill` (`components.oxnewitemspill` in a preset), from semantic
 * tokens only, so one set fits every preset. The shadow is the overlay's, so the pill looks as
 * raised as a popover over the list it floats on.
 */
export const newItemsPillTokens = {
  root: { top: '0.5rem', zIndex: '2' },
  float: { borderRadius: '2rem', shadow: '{overlay.popover.shadow}' },
};
