/** What the parts of this app share: quiet text, rows on one line, boxes with a head. */
export const LOOK = `
  :host { min-width: 0; }
  h2, h3, h4, p, ul, ol, dl, dd { margin: 0; }
  h2 { font-size: 1.25rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  h2.sub, h3 { font-size: 1rem; font-weight: 600; line-height: 1.5; }
  ul, ol { padding: 0; list-style: none; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .strong { font-weight: 600; }
  .bad { color: light-dark(var(--p-red-600), var(--p-red-400)); }
  .number { font-variant-numeric: tabular-nums; }
  .code { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-size: 0.8125rem; }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .wrap { flex-wrap: wrap; }
  .grow { flex: 1; min-width: 0; }
  .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .end { text-align: end; }
  .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
  .tight { gap: 0.5rem; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.375rem; }
  .field > label, .label { font-size: 0.875rem; font-weight: 500; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .link { color: inherit; border-radius: var(--p-content-border-radius); text-decoration: none; }
  .link:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
  button.link { padding: 0; border: 0; background: none; font: inherit; text-align: start; cursor: pointer; }
  :is(p-popover, p-menu, p-dialog) { display: contents; }
  p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; flex: none; white-space: nowrap; }
  .box, :host(.box) { min-width: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); overflow: clip; }
  .box > header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; box-sizing: border-box; min-height: 3rem; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
  @media (max-width: 40rem) { .two { grid-template-columns: minmax(0, 1fr); } }
`;
