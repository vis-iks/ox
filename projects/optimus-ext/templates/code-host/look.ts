/** What the parts of this page share: quiet text, rows on one line, boxes with a head. */
export const LOOK = `
  :host { min-width: 0; }
  h2, h3, h4, p, ul, ol, dl, dd { margin: 0; }
  h2 { font-size: 1.375rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  h3 { font-size: 1rem; font-weight: 600; }
  ul, ol { padding: 0; list-style: none; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.875em; overflow-wrap: anywhere; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .strong { font-weight: 600; }
  .good { color: var(--p-green-500); }
  .bad { color: var(--p-red-500); }
  .warn { color: var(--p-orange-500); }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .wrap { flex-wrap: wrap; }
  .grow { flex: 1; min-width: 0; }
  .wrap > .grow:not(:empty) { min-width: min(12rem, 100%); }
  .end { justify-content: flex-end; }
  .cut { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
  .tight { gap: 0.5rem; }
  .field { display: grid; gap: 0.375rem; }
  .field > label { font-size: 0.875rem; font-weight: 500; }
  .link { color: inherit; border-radius: var(--p-content-border-radius); text-decoration: none; }
  :is(a, span, button):has(> i.pi:first-child) { display: inline-flex; align-items: center; gap: 0.375rem; }
  :is(p-popover, p-menu, p-contextmenu, p-dialog) { display: contents; }
  p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; }
  .link:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
  .box { min-width: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: clip; }
  .box > header { display: flex; align-items: center; gap: 0.5rem 0.75rem; box-sizing: border-box; min-height: 3rem; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
  .rows > li { display: flex; align-items: center; gap: 0.75rem; min-width: 0; padding: 0.75rem 1rem; }
  .rows > li + li { border-top: 1px solid var(--p-content-border-color); }
  .rows > li:hover { background: color-mix(in srgb, var(--p-content-hover-background) 40%, transparent); }
`;
