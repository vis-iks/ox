/** What the parts of this page share: quiet text, rows on one line, the head of a panel. */
export const LOOK = `
  :host { min-width: 0; }
  h2, h3, h4, p, ul, ol, dl, dd { margin: 0; }
  ul, ol { padding: 0; list-style: none; }
  h2, h3 { font-size: 0.875rem; font-weight: 600; line-height: 1.5; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .tiny { font-size: 0.8125rem; }
  .strong { font-weight: 600; }
  .bad { color: var(--p-red-500); }
  .number { font-variant-numeric: tabular-nums; }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .wrap { flex-wrap: wrap; }
  .grow { flex: 1; min-width: 0; }
  .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
  .tight { gap: 0.5rem; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.375rem; }
  .field > label { font-size: 0.875rem; font-weight: 500; }
  :is(p-popover, p-menu, p-dialog, p-contextmenu) { display: contents; }
  .plain { display: block; box-sizing: border-box; width: 100%; min-width: 0; margin: 0; padding: 0; border: 0 none; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  .plain:focus-visible, .focus:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 1px; box-shadow: var(--p-focus-ring-shadow); }
  .panel-head { display: flex; align-items: center; gap: 0.25rem; box-sizing: border-box; min-height: 2.75rem; padding: 0.375rem 0.5rem 0.375rem 1rem; }
  .panel-head > :is(h2, h3) { flex: 1; min-width: 0; }
`;
