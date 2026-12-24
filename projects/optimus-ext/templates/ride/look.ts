/** What the panels share: rows, lines, prices and quiet text. */
export const LOOK = `
  :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; }
  h2 { margin: 0; font-size: 1.25rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  h3 { margin: 0.5rem 0 0; font-size: 1rem; font-weight: 600; }
  .between > h3 { margin: 0; }
  p { margin: 0; line-height: 1.5; }
  ul, ol { margin: 0; padding: 0; list-style: none; }
  .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
  .short { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .between { justify-content: space-between; }
  .grow { flex: 1; min-width: 0; }
  .text { display: grid; flex: 1; gap: 0.125rem; min-width: 0; overflow-wrap: anywhere; }
  .number { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .rows { margin-inline: -0.5rem; }
  .row { position: relative; display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; padding: 0.5rem; border-radius: var(--p-content-border-radius); }
  .row:hover, .row.on { background: var(--p-content-hover-background); }
  .row > i:first-child { flex: none; width: 1.25rem; color: var(--p-text-muted-color); text-align: center; }
  .main { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 500; text-align: start; cursor: pointer; overflow-wrap: anywhere; }
  .main::after { position: absolute; inset: 0; border-radius: var(--p-content-border-radius); content: ''; }
  .main:focus-visible { outline: none; }
  .main:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
  .row p-button, .row .over { position: relative; z-index: 1; }
  .fields { display: grid; gap: 0.375rem; }
  .fields > label:not(:first-child), .fields > .label:not(:first-child) { margin-top: 0.5rem; }
  .fields label, .label { font-size: 0.875rem; font-weight: 500; }
  .fields :is(input:not([type='checkbox']), textarea, p-select, ox-datetime-picker) { box-sizing: border-box; width: 100%; }
  .wrong { color: var(--p-red-500); font-size: 0.875rem; }
  .end { justify-content: flex-end; }
  .back { justify-self: start; margin: -0.25rem 0 -0.25rem -0.5rem; }
  .wide { display: block; }
  .wide ::ng-deep .p-button { width: 100%; }
  .star { color: var(--p-amber-500); font-size: 0.75rem; }
  p-rating { --p-rating-icon-active-color: var(--p-amber-500); --p-rating-icon-hover-color: var(--p-amber-500); }
  .plate { padding: 0.125rem 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-sm); font-weight: 600; white-space: nowrap; }
  .foot { position: sticky; bottom: -1rem; display: grid; gap: 0.75rem; margin: 0 -1rem -1rem; padding: 0.75rem 1rem 1rem; border-top: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
`;
