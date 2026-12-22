/** Design tokens of `p-galleria[oxStoryPaging]` (`components.oxstorypaging` in a preset). The bars lie over a picture, so they are light in both colour schemes. */
export const storyPagingTokens = {
  padding: '0.5rem',
  focusRing: { color: '{primary.color}' },
  bar: {
    height: '3px',
    gap: '0.25rem',
    borderRadius: '2px',
    background: 'color-mix(in srgb, {surface.0} 45%, transparent)',
    activeBackground: '{surface.0}',
  },
};
