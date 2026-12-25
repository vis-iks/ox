/** What the parts of this page share: quiet text, rows on one line, boxes with a head. */
export const LOOK = `
  :host { min-width: 0; }
  h2, h3, p, ul, ol, dl, dd { margin: 0; }
  h2 { font-size: 1.25rem; font-weight: 600; line-height: 1.3; }
  h3 { font-size: 1rem; font-weight: 600; line-height: 1.5; }
  ul, ol { padding: 0; list-style: none; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .strong { font-weight: 600; }
  .bad { color: light-dark(var(--p-red-600), var(--p-red-400)); }
  .number { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .end { text-align: end; }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .wrap { flex-wrap: wrap; }
  .grow { flex: 1; min-width: 0; }
  .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.375rem; }
  .field > label { font-size: 0.875rem; font-weight: 500; }
  .link { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; text-decoration: none; cursor: pointer; }
  .link:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
  .link:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  :is(p-popover, p-menu, p-dialog) { display: contents; }
  p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; }
  .box { min-width: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; }
  .box > header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; box-sizing: border-box; min-height: 3rem; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
`;
/** Fields that look like the text around them until you point at one or type in it. */
export const QUIET = `
  :host {
    --p-inputtext-border-color: transparent; --p-inputtext-background: transparent; --p-inputtext-shadow: none; --p-inputtext-hover-border-color: var(--p-content-border-color);
    --p-select-border-color: transparent; --p-select-background: transparent; --p-select-shadow: none; --p-select-hover-border-color: var(--p-content-border-color);
    --p-autocomplete-border-color: transparent; --p-autocomplete-background: transparent; --p-autocomplete-shadow: none; --p-autocomplete-hover-border-color: var(--p-content-border-color);
    --p-textarea-border-color: transparent; --p-textarea-background: transparent; --p-textarea-shadow: none; --p-textarea-hover-border-color: var(--p-content-border-color);
  }
`;
