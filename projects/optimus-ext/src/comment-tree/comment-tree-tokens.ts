/** Design tokens of `ox-comment-tree` (`components.oxcommenttree` in a preset), from semantic and primitive tokens only. */
export const commentTreeTokens = {
  borderRadius: '{border.radius.md}',
  item: { paddingTop: '0.5rem' },
  line: { indent: '0.875rem', color: '{content.border.color}', hoverColor: 'color-mix(in srgb, {primary.color} 45%, {content.border.color})' },
  head: { fontSize: '0.75rem' },
  body: { fontSize: '0.875rem' },
  author: { color: '{text.color}' },
  muted: { color: '{text.muted.color}' },
  highlight: { background: '{highlight.background}' },
  continue: { color: '{primary.color}' },
  tag: {
    borderRadius: '{border.radius.sm}',
    primary: { background: 'color-mix(in srgb, {primary.color} 16%, transparent)', color: '{primary.color}' },
    success: { background: 'color-mix(in srgb, {green.500} 18%, transparent)', color: 'color-mix(in srgb, {green.600} 70%, {text.color})' },
    info: { background: 'color-mix(in srgb, {sky.500} 18%, transparent)', color: 'color-mix(in srgb, {sky.600} 70%, {text.color})' },
    warn: { background: 'color-mix(in srgb, {amber.500} 18%, transparent)', color: 'color-mix(in srgb, {amber.600} 60%, {text.color})' },
    danger: { background: 'color-mix(in srgb, {red.500} 18%, transparent)', color: 'color-mix(in srgb, {red.600} 70%, {text.color})' },
    secondary: { background: '{content.hover.background}', color: '{text.muted.color}' },
  },
  focusRingColor: '{primary.color}',
};
