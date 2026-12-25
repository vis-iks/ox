/** The page while you write on it. Everything begins with `.ox-wiki-write`: the editor's text is in there too. */
export const WRITE = `
  .ox-wiki-write { display: flex; flex-direction: column; height: 100%; min-height: 0; }
  .ox-wiki-write > header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; padding: 0.375rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
  .ox-wiki-write :is(p-menu, p-popover, p-dialog) { display: contents; }
  .ox-wiki-write .tools { display: flex; flex: 1; align-items: center; min-width: 0; overflow-x: auto; scrollbar-width: none; }
  .ox-wiki-write .tools > * { flex: none; }
  .ox-wiki-write .tools .ox-rich-text-toolbar { flex-wrap: nowrap; }
  @container (max-width: 48rem) { .ox-wiki-write > header { padding-inline: 0.75rem; } .ox-wiki-write .tools { flex: 1 0 100%; order: 2; } .ox-wiki-write .kept { flex: 1; } }
  .ox-wiki-write .kept { color: var(--p-text-muted-color); font-size: 0.875rem; white-space: nowrap; }
  .ox-wiki-write .paper-scroll { container-type: inline-size; flex: 1; min-height: 0; overflow: auto; }
  .ox-wiki-write .paper { container-type: inline-size; box-sizing: border-box; max-width: 56rem; margin-inline: auto; padding: 1.5rem 4rem 6rem; }
  .ox-wiki-write .paper.full { max-width: none; }
  .ox-wiki-write .cover { position: relative; }
  .ox-wiki-write .cover img { display: block; width: 100%; height: clamp(6rem, 18cqi, 10.5rem); border-radius: var(--p-content-border-radius); object-fit: cover; }
  .ox-wiki-write .cover > span { position: absolute; inset: auto 0.5rem 0.5rem auto; display: flex; gap: 0.25rem; }
  .ox-wiki-write .add-cover { margin-inline-start: -0.625rem; }
  .ox-wiki-write .head { display: flex; align-items: flex-start; gap: 0.75rem; margin-block: 0.75rem 1rem; }
  .ox-wiki-write .head .emoji { font-size: 1.375rem; line-height: 1; }
  .ox-wiki-write .head textarea { flex: 1; min-width: 0; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; outline: none; color: inherit; font-size: 1.875rem; font-weight: 700; line-height: 1.25; resize: none; }
  .ox-wiki-write .frame { position: relative; --p-oxrichtext-field-padding: 0; --p-oxrichtext-field-max-height: none; --p-oxrichtext-field-min-height: 16rem; }
  .ox-wiki-write .frame .ox-rich-text-field { overflow: visible; }
  .ox-wiki-write .many { min-height: 1.25rem; margin: 2rem 0 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
  .ox-wiki-write .ProseMirror .live > * { pointer-events: none; }
  @container (max-width: 44rem) { .ox-wiki-write .paper { padding-inline: 1rem; } .ox-wiki-write .frame ox-wiki-block-handle { display: none; } }
`;
