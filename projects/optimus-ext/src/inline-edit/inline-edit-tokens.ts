/** Design tokens of `ox-inline-edit` (`components.oxinlineedit` in a preset), from semantic tokens only. */
export const inlineEditTokens = {
  display: {
    gap: '0.375rem',
    minHeight: '1.5rem',
    borderRadius: '{form.field.border.radius}',
    focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '1px' },
  },
  /** `opacity` is the resting value: a host that shows the pencil for its own reasons (an active grid cell) sets `--p-oxinlineedit-pencil-opacity`. */
  pencil: { fontSize: '0.6875rem', color: '{text.muted.color}', opacity: '0' },
  field: { height: '1.75rem', paddingBlock: '0.125rem' },
  problem: {
    background: '{content.background}',
    color: '{form.field.invalid.placeholder.color}',
    borderColor: '{form.field.invalid.border.color}',
    borderRadius: '{form.field.border.radius}',
    fontSize: '0.75rem',
    padding: '0.125rem 0.375rem',
  },
};
