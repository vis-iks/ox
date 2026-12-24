/** How the pages with cards look: the same edges, headings and grid everywhere. */
export const PAGE_STYLES = `
  :host { display: block; padding: 1.5rem; }
  .page { display: grid; gap: 2rem; max-width: 100rem; margin: 0 auto; }
  h1 { margin: 0; font-size: 1.5rem; font-weight: 600; }
  h2 { margin: 0; font-size: 1.125rem; font-weight: 600; }
  section { display: grid; gap: 1rem; min-width: 0; }
  .line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; min-height: 2.25rem; }
  .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; min-width: 0; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr)); gap: 1.5rem 1rem; }
  .covers { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 1.25rem 1rem; }
  /* One row of cards, however many fit. */
  .page { container: page / inline-size; }
  @container page (max-width: 50rem) { .one > :nth-child(n + 5) { display: none; } }
  @container page (min-width: 50rem) and (max-width: 67rem) { .one > :nth-child(n + 4) { display: none; } }
  @container page (min-width: 67rem) and (max-width: 84rem) { .one > :nth-child(n + 5) { display: none; } }
  @container page (min-width: 84rem) { .one > :nth-child(n + 6) { display: none; } }
  .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
  @media (max-width: 48rem) { :host { padding: 1rem; } .covers { grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr)); } }
`;
