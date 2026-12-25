/**
 * How a page looks, while you read it and while you write it. The text is not in a template, so these rules are not
 * tied to a component: they all begin with `.ox-wiki-text`.
 */
export const TEXT = `
  .ox-wiki-text { display: block; min-width: 0; --p-oxrichtext-content-gap: 1rem; }
  .ox-wiki-text .ox-rich-text-content > * + :is(h1, h2) { margin-block-start: 2rem; }
  .ox-wiki-text .ox-rich-text-content > * + h3 { margin-block-start: 1.5rem; }
  .ox-wiki-text :is(h1, h2, h3) { scroll-margin-top: 5rem; }
  .ox-wiki-text .ox-rich-text-content :is(td, th, .panel, .column, .fold, .inside, [data-type='detailsContent']) > * + * { margin-block-start: 0.5rem; }
  .ox-wiki-text .column > * + h3 { margin-block-start: 1.25rem; }

  .ox-wiki-text .scroll, .ox-wiki-text .tableWrapper { overflow-x: auto; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
  .ox-wiki-text table { width: 100%; border-spacing: 0; border-collapse: collapse; }
  .ox-wiki-text :is(td, th) { position: relative; min-width: 4.5rem; padding: 0.5rem 0.75rem; border: 0 solid var(--p-content-border-color); text-align: start; vertical-align: top; overflow-wrap: normal; }
  .ox-wiki-text :is(td, th) + :is(td, th) { border-inline-start-width: 1px; }
  .ox-wiki-text tr + tr > :is(td, th) { border-top-width: 1px; }
  .ox-wiki-text th { background: var(--p-content-hover-background); color: var(--p-content-hover-color); font-weight: 600; }
  .ox-wiki-text .selectedCell::after { position: absolute; inset: 0; background: color-mix(in srgb, var(--p-primary-color), transparent 85%); content: ''; pointer-events: none; }

  .ox-wiki-text .panel { --hue: var(--p-sky-500); --sign: '\\e924'; position: relative; padding: 0.75rem 1rem 0.75rem 2.875rem; border: 1px solid color-mix(in srgb, var(--hue), transparent 65%); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--hue), transparent 92%); }
  .ox-wiki-text .panel::before { position: absolute; inset-inline-start: 1rem; top: 0.75rem; color: var(--hue); font-family: 'openng-icons'; font-size: 1.125rem; line-height: 1.375rem; content: var(--sign); }
  .ox-wiki-text .panel.good { --hue: var(--p-green-500); --sign: '\\e90a'; }
  .ox-wiki-text .panel.care { --hue: var(--p-amber-500); --sign: '\\e922'; }
  .ox-wiki-text .panel.stop { --hue: var(--p-red-500); --sign: '\\e935'; }
  .ox-wiki-text .panel.choice { --hue: var(--p-violet-500); --sign: '\\e9c4'; }

  .ox-wiki-text .fold { border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
  .ox-wiki-text summary { position: relative; padding: 0.625rem 1rem 0.625rem 2.5rem; border-radius: inherit; font-weight: 600; list-style: none; }
  .ox-wiki-text details > summary { cursor: pointer; }
  .ox-wiki-text details > summary:hover { background: var(--p-content-hover-background); }
  .ox-wiki-text details > summary:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
  .ox-wiki-text details > summary::before, .ox-wiki-text div.fold > button::before { position: absolute; inset-inline-start: 1.125rem; top: 1.0625rem; width: 0.4375rem; height: 0.4375rem; border: solid var(--p-text-muted-color); border-width: 0 2px 2px 0; content: ''; transform: rotate(-45deg); transition: transform var(--p-content-transition-duration, 0.2s); }
  .ox-wiki-text details[open] > summary::before, .ox-wiki-text div.fold.is-open > button::before { transform: rotate(45deg); }
  .ox-wiki-text .fold .inside, .ox-wiki-text .fold [data-type='detailsContent'] { padding: 0 1rem 0.75rem 2.5rem; }
  .ox-wiki-text div.fold { position: relative; }
  .ox-wiki-text div.fold > button { position: absolute; z-index: 1; inset: 0 auto auto 0; width: 2.5rem; height: 2.625rem; border: 0; background: none; cursor: pointer; }
  .ox-wiki-text div.fold > button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -4px; }

  .ox-wiki-text .columns { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 1.5rem; }
  .ox-wiki-text .column { min-width: 0; }
  @container (max-width: 36rem) { .ox-wiki-text .columns { grid-auto-flow: row; } }

  .ox-wiki-text .state { --hue: var(--p-surface-500); display: inline-block; padding: 0 0.5rem; border-radius: 1rem; background: color-mix(in srgb, var(--hue), transparent 85%); color: color-mix(in srgb, var(--hue), var(--p-text-color) 45%); font-size: 0.8125em; font-weight: 600; line-height: 1.6; white-space: nowrap; }
  .ox-wiki-text .state.blue { --hue: var(--p-sky-500); }
  .ox-wiki-text .state.green { --hue: var(--p-green-500); }
  .ox-wiki-text .state.orange { --hue: var(--p-orange-500); }
  .ox-wiki-text .state.red { --hue: var(--p-red-500); }
  .ox-wiki-text .state.violet { --hue: var(--p-violet-500); }
  .ox-wiki-text .day { padding: 0 0.375rem; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); color: var(--p-content-hover-color); font-size: 0.9375em; white-space: nowrap; }
  .ox-wiki-text .day.late { background: color-mix(in srgb, var(--p-red-500), transparent 88%); color: color-mix(in srgb, var(--p-red-500), var(--p-text-color) 30%); }
  .ox-wiki-text .ox-rich-text-done .day { color: inherit; }
  .ox-wiki-text .ox-rich-text-done > :is(p, div) { color: var(--p-text-muted-color); }

  .ox-wiki-text .remark.here { border-bottom: 2px solid var(--p-amber-400); background: color-mix(in srgb, var(--p-amber-400), transparent 80%); cursor: pointer; }
  .ox-wiki-text .remark.here.on { background: color-mix(in srgb, var(--p-amber-400), transparent 55%); }

  .ox-wiki-text :is(h1, h2, h3) .to-here { display: inline-grid; place-items: center; width: 1.5rem; height: 1.5rem; margin-inline-start: 0.375rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: var(--p-text-muted-color); font-size: 0.875rem; vertical-align: middle; cursor: pointer; opacity: 0; }
  .ox-wiki-text :is(h1, h2, h3):hover .to-here, .ox-wiki-text .to-here:focus-visible { opacity: 1; }
  .ox-wiki-text .to-here:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
  .ox-wiki-text :is(.to-here, .take):focus-visible { outline: 2px solid var(--p-primary-color); }
  .ox-wiki-text .code { position: relative; }
  .ox-wiki-text .take { position: absolute; inset-inline-end: 0.5rem; top: 0.5rem; padding: 0.125rem 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-sm); background: var(--p-content-background); color: var(--p-text-muted-color); font: inherit; font-size: 0.8125rem; cursor: pointer; opacity: 0; }
  .ox-wiki-text .code:hover .take, .ox-wiki-text .take:focus-visible { opacity: 1; }
  .ox-wiki-text .take:hover { color: var(--p-text-color); }
  .ox-wiki-text .ox-rich-text-view img { cursor: zoom-in; }

  /* The two versions of a page over each other. */
  .ox-wiki-text ins { background: color-mix(in srgb, var(--p-green-500), transparent 75%); text-decoration: none; }
  .ox-wiki-text del { background: color-mix(in srgb, var(--p-red-500), transparent 80%); color: var(--p-text-muted-color); }
  .ox-wiki-text .new { background: color-mix(in srgb, var(--p-green-500), transparent 86%); }
  .ox-wiki-text .gone { background: color-mix(in srgb, var(--p-red-500), transparent 88%); color: var(--p-text-muted-color); text-decoration: line-through; }

  /* Only while you write. */
  .ox-wiki-text .ProseMirror-selectednode:is(.to-page, .day, .state, .ox-rich-text-mention) { outline: 2px solid var(--p-primary-color); outline-offset: 1px; }
  .ox-wiki-text .live.ProseMirror-selectednode { outline: 2px solid var(--p-primary-color); outline-offset: 2px; border-radius: var(--p-content-border-radius); }
  .ox-wiki-text .ProseMirror .columns { padding: 0.5rem; border-radius: var(--p-content-border-radius); outline: 1px dashed var(--p-content-border-color); }
  .ox-wiki-text .ProseMirror .live a { pointer-events: none; }
  .ox-wiki-text .ProseMirror .to-page { cursor: default; }
  .ox-wiki-text .ProseMirror-gapcursor::after { border-color: var(--p-text-color); }
`;
