/** How the forms in the dialogs look: a label above each field, a hint under it, the buttons at the end. */
export const FORM_STYLES = `
  :host { display: block; }
  form { display: grid; gap: 1.125rem; }
  .field { display: grid; gap: 0.375rem; min-width: 0; }
  label, .label { font-weight: 500; }
  .field > :is(input, textarea) { width: 100%; box-sizing: border-box; }
  .hint { color: var(--p-text-muted-color); font-size: 0.875rem; }
  .wrong { color: var(--p-form-field-invalid-border-color); font-size: 0.875rem; }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .foot { display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem; }
  p { margin: 0; }
`;
