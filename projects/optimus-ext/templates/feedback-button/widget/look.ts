/** What the parts of the widget share. */
export const LOOK = `
  :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; min-width: 0; --p-textarea-invalid-placeholder-color: var(--p-textarea-placeholder-color); --p-inputtext-invalid-placeholder-color: var(--p-inputtext-placeholder-color); }
  h2, h3, p, ul, ol, dl, dd { margin: 0; }
  h3 { font-size: 1rem; font-weight: 600; line-height: 1.5; }
  ul, ol { padding: 0; list-style: none; }
  .muted { color: var(--p-text-muted-color); }
  .small { font-size: 0.875rem; }
  .strong { font-weight: 600; }
  .bad { color: var(--p-red-500); font-size: 0.875rem; }
  .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .grow { flex: 1; min-width: 0; }
  .cut { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .field { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.375rem; }
  .field > :is(label, .label) { font-size: 0.875rem; font-weight: 500; }
  /* Stays in view while a long form scrolls under it. */
  footer { position: sticky; bottom: -1.25rem; z-index: 1; display: flex; justify-content: flex-end; gap: 0.5rem; margin: 0 -1.25rem -1.25rem; padding: 0.75rem 1.25rem 1.25rem; background: var(--p-overlay-modal-background); }
  .pick { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; width: 100%; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  .pick:hover { background: var(--p-content-hover-background); }
  .pick:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
`;
