import type { Editor } from '@tiptap/core';
import type { OxMentionOption, OxMentionTrigger } from 'optimus-ext/mention';

/** A character that completes something: a person or tag as one unit, or with `asText` the option's `value` as plain text (an emoji). */
export interface RichTextTrigger extends OxMentionTrigger {
  readonly options: readonly RichTextOption[];
  readonly asText?: boolean;
  /** Does something of its own with what was picked (`/` for a menu of blocks). What was typed is gone by then, and the caret is there. `false` still puts the mention in. */
  readonly run?: (option: RichTextOption, editor: Editor) => boolean | void;
  /** The most options shown for this character, in place of the field's `limit`. */
  readonly limit?: number;
}

/** What a character completes, or a command behind it. */
export interface RichTextOption extends OxMentionOption {
  /** The icon's classes (`pi pi-table`). */
  readonly icon?: string;
  /** The heading it stands under, as long as nothing is typed. */
  readonly group?: string;
}

/** One button of the toolbar; `|` is a line between two groups, `style` the menu with the headings. */
export type RichTextTool = 'style' | 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'link' | 'bulletList' | 'orderedList' | 'taskList' | 'blockquote' | 'codeBlock' | 'rule' | 'clear' | 'undo' | 'redo' | '|';

/** The toolbar of a mail, an issue or a document. */
export const RICH_TEXT_TOOLS: readonly RichTextTool[] = ['style', '|', 'bold', 'italic', 'strike', 'code', 'link', '|', 'bulletList', 'orderedList', 'taskList', '|', 'blockquote', 'codeBlock'];

/** The toolbar of a chat or a comment, where a heading has no place. */
export const RICH_TEXT_CHAT_TOOLS: readonly RichTextTool[] = ['bold', 'italic', 'strike', 'link', '|', 'bulletList', 'orderedList', '|', 'blockquote', 'code', 'codeBlock'];

const BLOCKS = new Set(['P', 'DIV', 'LI', 'UL', 'OL', 'BLOCKQUOTE', 'PRE', 'H1', 'H2', 'H3', 'H4', 'HR', 'TABLE', 'TR']);

/** The words of `html` as plain text, a line per paragraph or list item: for a preview, a search or a notification. */
export function richTextToPlain(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  let out = '';
  const line = () => {
    if (out && !out.endsWith('\n')) out += '\n';
  };
  const walk = (node: Node): void => {
    if (node.nodeType === 3) out += node.textContent ?? '';
    else if (node.nodeName === 'BR') out += '\n';
    else {
      const block = BLOCKS.has(node.nodeName);
      if (block) line();
      node.childNodes.forEach(walk);
      if (block) line();
    }
  };
  walk(new DOMParser().parseFromString(html, 'text/html').body);
  return out.trim();
}

/** One task of a text, in the order they are written. */
export interface RichTextTask {
  readonly text: string;
  readonly checked: boolean;
}
const TASK = 'li[data-type="taskItem"]';

/** The tasks in `html`: for "3 of 5 done", or a list of what is left. */
export function richTextTasks(html: string): readonly RichTextTask[] {
  if (typeof DOMParser === 'undefined' || !html.includes('taskItem')) return [];
  return [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll<HTMLElement>(TASK)].map((item) => {
    const own = item.cloneNode(true) as HTMLElement;
    own.querySelectorAll('ul, ol, label').forEach((inner) => inner.remove());
    return { text: (own.textContent ?? '').replace(/\s+/g, ' ').trim(), checked: item.getAttribute('data-checked') === 'true' };
  });
}

/** `html` with the task at `index` checked or not. */
export function checkRichTextTask(html: string, index: number, checked: boolean): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  const item = body.querySelectorAll<HTMLElement>(TASK)[index];
  if (!item) return html;
  item.setAttribute('data-checked', String(checked));
  item.classList.toggle('ox-rich-text-done', checked);
  if (!item.classList.length) item.removeAttribute('class');
  return body.innerHTML;
}

/** Whether nothing was written: no words, no picture, no line. */
export function isRichTextEmpty(html: string): boolean {
  return !/<(img|hr)\b/i.test(html) && richTextToPlain(html) === '';
}

/** Plain text as rich text: its special characters made safe, a paragraph per line. */
export function plainToRichText(text: string): string {
  if (!text) return '';
  const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return safe.split('\n').map((line) => `<p>${line}</p>`).join('');
}

/** An address as typed (`optimus.dev`, `ada@example.org`) as one that can be opened, or `null` for one that must not be (`javascript:`). */
export function linkAddress(typed: string): string | null {
  const text = typed.trim();
  if (!text || /\s/.test(text)) return null;
  if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(text)) return text;
  if (/^[^@/]+@[^@/]+\.[^@/]+$/.test(text)) return `mailto:${text}`;
  return /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/:]+:\d+/.test(text) ? null : `https://${text}`;
}
