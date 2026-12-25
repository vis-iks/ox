import { shortDay, slug } from './words';

/**
 * The text of a page is HTML, as the editor gives it. These functions read it, and change the one thing they are
 * for: a task, a remark, the title in a link. Every link to a page, day, person, task and remark is found by its
 * class or type, so nothing has to be stored beside the text.
 */
const parse = (html: string): HTMLElement => new DOMParser().parseFromString(html, 'text/html').body;

export interface Heading {
  readonly id: string;
  readonly text: string;
  readonly level: number;
}
const HEADINGS = 'h1, h2, h3';
/** The headings of a page, each with the anchor it gets. */
export function headings(root: ParentNode): readonly (Heading & { readonly element: HTMLElement })[] {
  const seen = new Map<string, number>();
  return [...root.querySelectorAll<HTMLElement>(HEADINGS)]
    .filter((element) => element.textContent?.trim())
    .map((element) => {
      const text = element.textContent!.trim();
      const name = slug(text);
      const times = seen.get(name) ?? 0;
      seen.set(name, times + 1);
      return { id: times ? `${name}-${times + 1}` : name, text, level: Number(element.tagName[1]), element };
    });
}
export const outline = (html: string): readonly Heading[] => headings(parse(html)).map(({ id, text, level }) => ({ id, text, level }));

export interface Todo {
  /** Which task of the page it is, from the top. */
  readonly at: number;
  readonly text: string;
  readonly done: boolean;
  readonly who: string | null;
  readonly due: string | null;
}
const TASKS = 'li[data-type="taskItem"]';
/** The tasks of a page: who they are for is the first person named in them, and when is the first day. */
export function todosOf(html: string): readonly Todo[] {
  if (!html.includes('taskItem')) return [];
  return [...parse(html).querySelectorAll<HTMLElement>(TASKS)].map((item, at) => {
    const own = item.cloneNode(true) as HTMLElement;
    own.querySelectorAll('ul, ol, label').forEach((inner) => inner.remove());
    const who = own.querySelector<HTMLElement>('[data-type="mention"]');
    const day = own.querySelector<HTMLElement>('time');
    const found = { who: who?.dataset['id'] ?? null, due: day?.getAttribute('datetime') ?? null };
    who?.remove();
    day?.remove();
    return { at, text: own.textContent!.replace(/\s+/g, ' ').replace(/\s*[,:]\s*$/, '').trim(), done: item.dataset['checked'] === 'true', ...found };
  });
}

/** The pages a text links to, each once. */
export const linksOf = (html: string): readonly string[] => (html.includes('to-page') ? [...new Set([...parse(html).querySelectorAll<HTMLAnchorElement>('a.to-page')].map(pageOf))] : []);
export const pageOf = (link: Element): string => (link.getAttribute('href') ?? '').split('/').at(-1)!;
export const mentionsIn = (html: string): readonly string[] => (html.includes('"mention"') ? [...new Set([...parse(html).querySelectorAll<HTMLElement>('[data-type="mention"]')].map(({ dataset }) => dataset['id'] ?? ''))] : []);
/** The same text with the titles that the linked pages have now; `null` is a page the reader cannot open. */
export function fresh(html: string, titleOf: (page: string) => string | null): string {
  if (!html.includes('to-page')) return html;
  const body = parse(html);
  body.querySelectorAll<HTMLAnchorElement>('a.to-page').forEach((link) => {
    const title = titleOf(pageOf(link));
    link.classList.toggle('lost', title === null);
    link.textContent = title ?? 'A page you cannot open';
  });
  return body.innerHTML;
}

/** What is one thing in the text: a remark goes around all of it. */
const WHOLE = 'a.to-page, time, .state, [data-type="mention"], .ox-rich-text-mention';
/** What the reader sees and the text does not have. */
const EXTRA = '.live, li > label, .extra';
/** The pieces of text of a page in their order, without what is added while reading. */
export function textsOf(root: Node): readonly Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, (node) => (node.parentElement?.closest(EXTRA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  const found: Text[] = [];
  while (walker.nextNode()) found.push(walker.currentNode as Text);
  return found;
}
/** Marks the words from one place in the text to another for a remark. The places count letters, as `textsOf` gives them. */
export function mark(html: string, id: string, from: number, to: number): string {
  const body = parse(html);
  const wrap = (node: Node) => {
    const span = document.createElement('span');
    span.className = `remark r-${id}`;
    node.parentNode!.insertBefore(span, node);
    span.append(node);
  };
  let at = 0;
  const done = new Set<Element>();
  for (const text of textsOf(body)) {
    const [start, end] = [Math.max(from - at, 0), Math.min(to - at, text.length)];
    at += text.length;
    if (start >= end || !text.data.slice(start, end).trim()) continue;
    const whole = text.parentElement!.closest(WHOLE);
    if (whole) {
      if (!done.has(whole)) wrap(whole);
      done.add(whole);
      continue;
    }
    const piece = start ? text.splitText(start) : text;
    if (end - start < piece.length) piece.splitText(end - start);
    wrap(piece);
  }
  return body.innerHTML;
}
export function unmark(html: string, ids: readonly string[]): string {
  if (!html.includes('remark')) return html;
  const body = parse(html);
  for (const id of ids) body.querySelectorAll(`.r-${CSS.escape(id)}`).forEach((span) => span.replaceWith(...span.childNodes));
  body.normalize();
  return body.innerHTML;
}
/** The remarks in a text, in the order they stand there. */
export const marksOf = (html: string): readonly string[] => (html.includes('remark') ? [...new Set([...parse(html).querySelectorAll('.remark')].map(markOf))] : []);
export const markOf = (span: Element): string => [...span.classList].find((own) => own.startsWith('r-'))?.slice(2) ?? '';

/** How many minutes it takes to read. */
export function minutes(html: string): number {
  const words = parse(html).textContent!.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/* What the example pages are written with; each gives what the editor would. */
export const p = (...text: readonly string[]): string => text.map((own) => `<p>${own}</p>`).join('');
export const h2 = (text: string): string => `<h2>${text}</h2>`;
export const h3 = (text: string): string => `<h3>${text}</h3>`;
export const ul = (...items: readonly string[]): string => `<ul>${items.map((own) => `<li><p>${own}</p></li>`).join('')}</ul>`;
export const ol = (...items: readonly string[]): string => `<ol>${items.map((own) => `<li><p>${own}</p></li>`).join('')}</ol>`;
export const todo = (text: string, done = false): string => `<li data-type="taskItem" data-checked="${done}"${done ? ' class="ox-rich-text-done"' : ''}><p>${text}</p></li>`;
export const todos = (...items: readonly string[]): string => `<ul data-type="taskList" class="ox-rich-text-tasks">${items.join('')}</ul>`;
export const table = (head: readonly string[], ...rows: readonly (readonly string[])[]): string => `<table><tbody><tr>${head.map((own) => `<th colspan="1" rowspan="1"><p>${own}</p></th>`).join('')}</tr>${rows.map((row) => `<tr>${row.map((own) => `<td colspan="1" rowspan="1"><p>${own}</p></td>`).join('')}</tr>`).join('')}</tbody></table>`;
export type PanelKind = 'info' | 'good' | 'care' | 'stop' | 'choice';
export const panel = (kind: PanelKind, ...text: readonly string[]): string => `<div class="panel ${kind}">${p(...text)}</div>`;
export const fold = (title: string, inside: string): string => `<details class="fold"><summary>${title}</summary><div data-type="detailsContent">${inside}</div></details>`;
export const columns = (...all: readonly string[]): string => `<div class="columns">${all.map((own) => `<div class="column">${own}</div>`).join('')}</div>`;
export type LiveKind = 'under' | 'contents' | 'tasks' | 'labelled' | 'latest';
export const live = (kind: LiveKind, about = ''): string => `<div class="live ${kind}"${about ? ` title="${about}"` : ''}></div>`;
export const state = (text: string, tone: string): string => `<span class="state ${tone}">${text}</span>`;
export const day = (iso: string): string => `<time class="day" datetime="${iso}">${shortDay(iso)}</time>`;
export const to = (page: string, title = page): string => `<a class="to-page" href="#/page/${page}">${title}</a>`;
export const who = (id: string, name: string): string => `<span class="ox-rich-text-mention" data-type="mention" data-id="${id}" data-label="${name}" data-mention-suggestion-char="@">@${name}</span>`;
export const about = (id: string, text: string): string => `<span class="remark r-${id}">${text}</span>`;
export const code = (text: string): string => `<pre><code>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></pre>`;
export const picture = (src: string, alt: string, width?: string): string => `<img src="${src}" alt="${alt}"${width ? ` width="${width}"` : ''}>`;
