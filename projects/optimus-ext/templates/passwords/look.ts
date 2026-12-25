/** What the parts of this page share: quiet text, rows on one line, boxes with a head. */
export const LOOK = `
  :host { min-width: 0; }
  h2, h3, h4, p, ul, ol, dl, dd { margin: 0; }
  h2 { font-size: 1.25rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  h2.sub, h3 { font-size: 1rem; font-weight: 600; line-height: 1.5; }
  ul, ol { padding: 0; list-style: none; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .bad { color: var(--p-red-500); }
  .number { font-variant-numeric: tabular-nums; }
  .code { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .wrap { flex-wrap: wrap; }
  .grow { flex: 1; min-width: 0; }
  .end { justify-content: flex-end; }
  .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
  .tight { gap: 0.5rem; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.375rem; }
  .field > label, .label { font-size: 0.875rem; font-weight: 500; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .wide { grid-column: 1 / -1; }
  .link { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; text-decoration: none; cursor: pointer; }
  .link:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
  .strong { font-weight: 600; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  :is(p-popover, p-menu, p-dialog, p-contextmenu) { display: contents; }
  p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }
  .box, :host(.box) { min-width: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; }
  .box > header, :host(.box) > header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; box-sizing: border-box; min-height: 3rem; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
  header > :is(h2, h3).grow { flex-basis: auto; }
  .rows > li, .row { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; min-height: 3.5rem; padding: 0.5rem 0.75rem 0.5rem 1rem; }
  .rows > li + li, .row + .row { border-top: 1px solid var(--p-content-border-color); }
  .two-lines { display: grid; min-width: 0; flex: 1; }
  @media (max-width: 40rem) { .two { grid-template-columns: minmax(0, 1fr); } }
`;
/** A page in the middle that scrolls as a whole. */
export const PAGE = `:host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; padding-bottom: 2rem; }`;
