import { Component, ViewEncapsulation } from '@angular/core';

/**
 * How the text of a note looks, while writing, reading and in a card over a link. The editor and the overlays make
 * their own elements, so these styles hold for the whole page; each begins with `.note-text`. The page has it once.
 */
@Component({
  selector: 'ox-notes-prose',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styles: `
    ox-notes-prose { display: none; }
    .note-text { --p-oxrichtext-field-padding: 0; --p-oxrichtext-field-max-height: none; --p-oxrichtext-field-min-height: 0; --p-oxrichtext-content-line-height: 1.65; --p-oxrichtext-content-gap: 0.875em; font-size: var(--note-size, 1rem); }
    .note-text .ox-rich-text-field { overflow: visible; }
    .note-text .ox-rich-text-content { tab-size: 2; }
    .note-text .ox-rich-text-content > * { margin-block: 0; }
    .note-text .ox-rich-text-content > * + * { margin-block-start: 0.875em; }
    .note-text .ox-rich-text-content > p + :is(ul, ol) { margin-block-start: 0.5em; }
    .note-text .ox-rich-text-content :is(h1, h2, h3, h4, h5, h6) { margin: 0; font-weight: 650; letter-spacing: -0.01em; text-wrap: balance; }
    .note-text .ox-rich-text-content h1 { font-size: 1.625em; }
    .note-text .ox-rich-text-content h2 { font-size: 1.3125em; }
    .note-text .ox-rich-text-content h3 { font-size: 1.125em; }
    .note-text .ox-rich-text-content :is(h4, h5, h6) { font-size: 1em; line-height: 1.5; }
    .note-text .ox-rich-text-content :is(h5, h6) { color: var(--p-text-muted-color); }
    .note-text .ox-rich-text-content > * + :is(h1, h2, h3) { margin-block-start: 1.375em; }
    .note-text .ox-rich-text-content > * + :is(h4, h5, h6) { margin-block-start: 1.125em; }
    .note-text .ox-rich-text-content > :is(h1, h2, h3, h4, h5, h6) + * { margin-block-start: 0.5em; }
    .note-text .ox-rich-text-content li > :is(ul, ol), .note-text .ox-rich-text-content li > div > :is(ul, ol) { margin-block-start: 0.25rem; }
    .note-text .ox-rich-text-content li::marker { color: var(--p-text-muted-color); }
    .note-text .ox-rich-text-tasks > li > label, .note-text .ox-rich-text-box, .note-text .ox-rich-text-view .ox-rich-text-tasks > li::before { top: 0.27em; }
    .note-text .ox-rich-text-view .ox-rich-text-tasks > .ox-rich-text-done::after { top: calc(0.27em + 0.125rem); }
    .note-text .ox-rich-text-done > :is(p, div > p) { color: var(--p-text-muted-color); text-decoration: line-through; text-decoration-color: color-mix(in srgb, currentColor, transparent 40%); }
    .note-text .ox-rich-text-tasks > li > label input { box-sizing: border-box; border: 1px solid var(--p-oxrichtext-task-border-color); border-radius: var(--p-oxrichtext-task-border-radius); appearance: none; background: transparent; transition: background var(--p-transition-duration), border-color var(--p-transition-duration); }
    .note-text .ox-rich-text-tasks > li > label input:hover { border-color: var(--p-form-field-hover-border-color, var(--p-text-muted-color)); }
    .note-text .ox-rich-text-tasks > li > label input:checked { border-color: var(--p-oxrichtext-task-checked-background); background: var(--p-oxrichtext-task-checked-background); }
    .note-text .ox-rich-text-tasks > li > label input:checked::after { display: block; width: 0.25rem; height: 0.5rem; margin: 0.0625rem auto 0; border: solid var(--p-oxrichtext-task-checked-color); border-width: 0 2px 2px 0; content: ''; transform: rotate(45deg); }
    .note-text .ox-rich-text-tasks > li > label input:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 2px; box-shadow: var(--p-focus-ring-shadow); }
    .note-text .ox-rich-text-tasks > li[data-checked='true'] > div > p { color: var(--p-text-muted-color); text-decoration: line-through; text-decoration-color: color-mix(in srgb, currentColor, transparent 40%); }
    .note-text .ox-rich-text-content pre { font-size: 0.875em; line-height: 1.55; }
    .note-text .ox-rich-text-content pre code { font-size: 1em; }
    .note-text .ox-rich-text-content img { margin-inline: 0; }
    .note-text hr { margin-block: 1.5em; }

    .note-text .note-link { color: var(--p-primary-color); text-decoration: none; cursor: pointer; border-radius: var(--p-border-radius-xs, 2px); }
    .note-text .note-link:hover { text-decoration: underline; text-underline-offset: 0.2em; }
    .note-text .note-link.missing { color: var(--p-text-muted-color); text-decoration: underline dashed 1px; text-underline-offset: 0.25em; }
    .note-text .note-link.missing:hover { color: var(--p-text-color); }
    .note-text .note-link.ProseMirror-selectednode { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .note-text .note-tag { padding: 0.0625em 0.4375em; border-radius: 1em; background: color-mix(in srgb, var(--p-primary-color), transparent 90%); color: var(--p-primary-color); font-size: 0.9em; text-decoration: none; cursor: pointer; }
    .note-text .note-tag:hover { background: color-mix(in srgb, var(--p-primary-color), transparent 82%); }
    .note-text mark { padding-block: 0.0625em; border-radius: var(--p-border-radius-xs, 2px); background: color-mix(in srgb, var(--p-yellow-400), transparent 60%); color: inherit; }

    .note-text .tableWrapper { overflow-x: auto; }
    .note-text table { width: auto; max-width: 100%; border-collapse: collapse; font-size: 0.9375em; line-height: 1.5; }
    .note-text :is(th, td) { position: relative; min-width: 4rem; padding: 0.375rem 0.75rem; border: 1px solid var(--p-content-border-color); vertical-align: top; text-align: start; }
    .note-text .align-center { text-align: center; }
    .note-text .align-right { text-align: right; font-variant-numeric: tabular-nums; }
    .note-text th { background: var(--p-content-hover-background); font-weight: 600; }
    .note-text :is(th, td) > p { margin: 0; }
    .note-text .selectedCell::after { position: absolute; inset: 0; background: var(--p-highlight-background); opacity: 0.5; content: ''; pointer-events: none; }

    .note-callout { --hue: var(--p-blue-500); padding: 0.75rem 1rem; border: 1px solid color-mix(in srgb, var(--hue), transparent 75%); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--hue), transparent 92%); }
    .note-callout-head { display: flex; align-items: center; gap: 0.5rem; margin: 0; font-weight: 600; }
    .note-callout-head > .pi { color: var(--hue); }
    summary.note-callout-head { cursor: pointer; list-style: none; border-radius: var(--p-content-border-radius); }
    summary.note-callout-head::-webkit-details-marker { display: none; }
    summary.note-callout-head::after { width: 0.375rem; height: 0.375rem; margin-inline: 0.25rem; border: solid var(--p-text-muted-color); border-width: 0 1.5px 1.5px 0; content: ''; transform: rotate(-45deg); transition: transform var(--p-transition-duration); }
    details[open] > summary.note-callout-head::after { transform: rotate(45deg); }
    .note-callout-body { margin-block-start: 0.375rem; }
    .note-callout-body:empty, .note-callout-body:not(:has(> :nth-child(2))):has(> p:only-child:empty) { display: none; }
    .note-callout-body > * + * { margin-block-start: 0.5rem !important; }
    .ProseMirror .note-callout-body { display: block !important; }
    .ProseMirror .note-callout.folded > .note-callout-body { display: none !important; }
    .note-callout.hue-cyan { --hue: var(--p-cyan-500); } .note-callout.hue-sky { --hue: var(--p-sky-500); } .note-callout.hue-teal { --hue: var(--p-teal-500); }
    .note-callout.hue-green { --hue: var(--p-green-500); } .note-callout.hue-yellow { --hue: var(--p-yellow-500); } .note-callout.hue-orange { --hue: var(--p-orange-500); }
    .note-callout.hue-red { --hue: var(--p-red-500); } .note-callout.hue-violet { --hue: var(--p-violet-500); } .note-callout.hue-slate { --hue: var(--p-slate-500); }

    @media (prefers-reduced-motion: reduce) { summary.note-callout-head::after { transition: none; } }
  `,
})
export class NoteProse {}
