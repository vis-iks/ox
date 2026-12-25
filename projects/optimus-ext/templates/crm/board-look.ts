/** How the board and the forecast look: columns on a soft ground that share the width, and scroll when there is no room. */
export const BOARD = `
  :host { display: block; flex: 1; min-height: 0; margin-inline: -0.5rem; --p-oxkanban-board-padding: 0 0.5rem 0.5rem; --p-oxkanban-board-gap: 0.75rem; --p-oxkanban-column-width: 15rem; --p-oxkanban-header-padding: 0.5rem; --p-oxkanban-list-gap: 0.5rem; --p-oxkanban-list-padding: 0.25rem 0.5rem 0.5rem; --p-oxkanban-card-padding-x: 0.75rem; --p-oxkanban-card-padding-y: 0.75rem; }
  :host ::ng-deep .ox-kanban-column { background: color-mix(in srgb, var(--p-content-hover-background) 45%, var(--p-content-background)); }
  :host ::ng-deep .ox-kanban-column:not(.ox-kanban-column-collapsed) { flex-grow: 1; }
  :host ::ng-deep .ox-kanban-column-collapsed :is(h3, .sum) { writing-mode: vertical-rl; }
  h3 { font-size: 0.875rem; }
  .sum { font-variant-numeric: tabular-nums; }
  .add { margin-inline-start: auto; }
  @media (max-width: 40rem) { :host { --p-oxkanban-column-width: min(17rem, 80vw); } }
`;
