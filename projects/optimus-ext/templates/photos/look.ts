/** What the parts of this page share: quiet text, rows on one line, boxes with a head. */
export const LOOK = `
  :host { min-width: 0; }
  h2, h3, h4, p, ul, ol, dl, dd { margin: 0; }
  h2 { font-size: 1.25rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  h3 { font-size: 1rem; font-weight: 600; line-height: 1.5; }
  ul, ol { padding: 0; list-style: none; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .strong { font-weight: 600; }
  .number { font-variant-numeric: tabular-nums; }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .wrap { flex-wrap: wrap; }
  .grow { flex: 1; min-width: 0; }
  .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stack { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.375rem; }
  .field > label, .label { font-size: 0.875rem; font-weight: 500; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .plain { padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; border-radius: var(--p-content-border-radius); }
  .plain:focus-visible, a:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 2px; }
  .link { color: inherit; text-decoration: none; border-radius: var(--p-content-border-radius); }
  .link:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
  :is(p-popover, p-menu, p-dialog) { display: contents; }
  p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; }
`;
/** Fields that also stand on the dark ground of the viewer: they take their colours from where they are. */
export const FIELDS = `
  :is(input, textarea) { background: var(--p-form-field-background); color: var(--p-form-field-color); border-color: var(--p-form-field-border-color); }
  :is(input, textarea)::placeholder { color: var(--p-form-field-placeholder-color); }
  :is(input, textarea):enabled:hover { border-color: var(--p-form-field-hover-border-color); }
  :is(input, textarea):enabled:focus { border-color: var(--p-form-field-focus-border-color); }
`;
/** A page that scrolls as a whole: a column with air around it. */
export const PAGE = `
  :host { display: block; height: 100%; overflow: auto; box-sizing: border-box; padding: 1.25rem 1.5rem 2rem; }
  @media (max-width: 40rem) { :host { padding: 1rem 1rem 2rem; } }
`;
/** A page with a head above a grid that scrolls by itself. */
export const FILLED = `
  :host { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; padding: 1rem 1.5rem 0.75rem; }
  .head > .grow { flex-basis: 15rem; }
  ox-photos-grid { flex: 1; min-height: 0; }
  @media (max-width: 40rem) { .head { padding: 0.75rem 1rem 0.5rem; } }
`;
