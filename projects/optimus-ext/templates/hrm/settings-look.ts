/** Rows in a box, for the settings. */
export const ROWS = `
  :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  .row { display: flex; align-items: center; gap: 0.75rem; min-height: 3.25rem; box-sizing: border-box; padding: 0.375rem 0.5rem 0.375rem 1rem; background: var(--p-content-background); }
  .row + .row { border-top: 1px solid var(--p-content-border-color); }
  .row ox-inline-edit { display: block; }
  form input { width: 14rem; }
  @media (max-width: 40rem) { .row { flex-wrap: wrap; } }
`;
