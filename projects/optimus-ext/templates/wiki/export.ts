import { generateJSON } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { richTextExtensions } from 'optimus-ext/rich-text';
import { blocks } from './blocks';
import type { Doc } from './model';
import { slug } from './words';

const extensions = [...richTextExtensions({ placeholder: () => '', enter: () => false, link: () => false, suggestions: [{ char: '@' }] }), ...blocks()];
const markdown = new MarkdownManager({ extensions });

/** A page as Markdown. Tiptap writes it, with the same blocks the page is written with. */
export const markdownOf = ({ title, html }: Pick<Doc, 'title' | 'html'>): string => `# ${title}\n\n${markdown.serialize(generateJSON(html, extensions)).trim()}\n`;
/** Markdown as the text of a page. */
export const contentOf = (text: string) => markdown.parse(text);
/** How the page looks outside the wiki. */
const PAPER = `
  body { max-width: 44rem; margin: 3rem auto; padding: 0 1rem; font: 1rem/1.6 system-ui; }
  h1, h2, h3 { line-height: 1.25; break-after: avoid; }
  table { width: 100%; border-collapse: collapse; }
  td, th { padding: 0.5rem; border: 1px solid #ccc; text-align: start; vertical-align: top; }
  :is(td, th, li, .panel) > p { margin: 0; }
  .panel { margin-block: 1rem; padding: 0.5rem 1rem; border-inline-start: 4px solid #888; background: #f5f5f5; }
  .columns { display: flex; gap: 1.5rem; }
  .column { flex: 1; }
  img { max-width: 100%; }
  a { color: inherit; }
  tr, .panel, img { break-inside: avoid; }
  [data-type=taskList] { padding: 0; }
  [data-type=taskItem] { display: flex; gap: 0.5rem; }
  [data-type=taskItem]::before { content: '\\2610'; }
  [data-type=taskItem][data-checked=true]::before { content: '\\2611'; }
  summary { font-weight: 600; }
  @page { margin: 2cm; }
  @media print { body { max-width: none; margin: 0; padding: 0; font-size: 11pt; } }
`;
const plain = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** The page on its own, with everything that folds open. */
export const webPage = ({ title, html }: Pick<Doc, 'title' | 'html'>): string => `<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<title>${plain(title)}</title>\n<style>${PAPER}</style>\n<h1>${plain(title)}</h1>\n${html.replaceAll('<details', '<details open')}\n</html>\n`;

/** Gives the page as a file. */
export function download(doc: Doc, kind: 'md' | 'html'): void {
  const file = new Blob([kind === 'md' ? markdownOf(doc) : webPage(doc)], { type: kind === 'md' ? 'text/markdown' : 'text/html' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: `${slug(doc.title)}.${kind}` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Prints the page without the wiki around it; the browser can save it as a PDF, too. */
export function printPage(doc: Doc): void {
  const frame = document.createElement('iframe');
  // Nothing in the text may run.
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
  Object.assign(frame.style, { position: 'fixed', width: '0', height: '0', border: '0' });
  frame.setAttribute('aria-hidden', 'true');
  frame.srcdoc = webPage(doc);
  frame.onload = () => {
    frame.contentWindow!.addEventListener('afterprint', () => frame.remove());
    frame.contentWindow!.print();
  };
  document.body.append(frame);
}
