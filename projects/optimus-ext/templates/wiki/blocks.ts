import { type Editor, Extension, type Extensions, Mark, Node, mergeAttributes } from '@tiptap/core';
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details';
import { TableKit } from '@tiptap/extension-table';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import type { LiveKind, PanelKind } from './html';
import { shortDay } from './words';

/** Draws something of the wiki's own in the editor, and gives the way to take it away again. */
export type Draw = (place: HTMLElement, kind: LiveKind, about: string) => () => void;

const PANELS = ['info', 'good', 'care', 'stop', 'choice'];
const LIVES = ['under', 'contents', 'tasks', 'labelled', 'latest'];
const TONES = ['grey', 'blue', 'green', 'orange', 'red', 'violet'];
/** The one of these that is a class of the element. */
const among = (all: readonly string[]) => (element: HTMLElement) => all.find((own) => element.classList.contains(own)) ?? all[0];

const Panel = Node.create({
  name: 'panel',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({ kind: { default: 'info', parseHTML: among(PANELS), renderHTML: ({ kind }) => ({ class: `panel ${kind}` }) } }),
  parseHTML: () => [{ tag: 'div.panel' }],
  renderHTML: ({ HTMLAttributes }) => ['div', HTMLAttributes, 0],
  renderMarkdown: (node, helpers) => helpers.renderChildren(node.content ?? [], '\n\n').replace(/^/gm, '> '),
});

const Columns = Node.create({
  name: 'columns',
  group: 'block',
  content: 'column column+',
  defining: true,
  isolating: true,
  parseHTML: () => [{ tag: 'div.columns' }],
  renderHTML: () => ['div', { class: 'columns' }, 0],
  renderMarkdown: (node, helpers) => helpers.renderChildren(node.content ?? [], '\n\n'),
});
const Column = Node.create({
  name: 'column',
  content: 'block+',
  isolating: true,
  parseHTML: () => [{ tag: 'div.column' }],
  renderHTML: () => ['div', { class: 'column' }, 0],
  renderMarkdown: (node, helpers) => helpers.renderChildren(node.content ?? [], '\n\n'),
});

/** A block that fills itself: the pages under this one, the tasks, what is new. Saved as its name only. */
const Live = Node.create<{ draw: Draw }>({
  name: 'live',
  group: 'block',
  atom: true,
  addOptions: () => ({ draw: () => () => undefined }),
  addAttributes: () => ({
    kind: { default: 'under', parseHTML: among(LIVES), renderHTML: ({ kind }) => ({ class: `live ${kind}` }) },
    about: { default: '', parseHTML: (element) => element.getAttribute('title') ?? '', renderHTML: ({ about }) => (about ? { title: about } : {}) },
  }),
  parseHTML: () => [{ tag: 'div.live' }],
  renderHTML: ({ HTMLAttributes }) => ['div', HTMLAttributes],
  renderMarkdown: () => '',
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement('div');
      dom.className = `live ${node.attrs['kind']}`;
      const stop = this.options.draw(dom, node.attrs['kind'], node.attrs['about']);
      return { dom, destroy: stop, ignoreMutation: () => true };
    };
  },
});

/** A link to another page. It has the title that page has now, so a new title needs no search and replace. */
const PageLink = Node.create({
  name: 'pageLink',
  group: 'inline',
  inline: true,
  atom: true,
  priority: 1001,
  addAttributes: () => ({ page: { default: '', rendered: false, parseHTML: (element) => (element.getAttribute('href') ?? '').split('/').at(-1) }, title: { default: '', rendered: false, parseHTML: (element) => element.textContent } }),
  parseHTML: () => [{ tag: 'a.to-page', priority: 1001 }],
  renderHTML: ({ node }) => ['a', { class: 'to-page', href: `#/page/${node.attrs['page']}` }, node.attrs['title']],
  renderText: ({ node }) => node.attrs['title'],
  renderMarkdown: (node) => `[${node.attrs?.['title']}](#/page/${node.attrs?.['page']})`,
});
const Day = Node.create({
  name: 'day',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ day: { default: '', rendered: false, parseHTML: (element) => element.getAttribute('datetime') } }),
  parseHTML: () => [{ tag: 'time' }],
  renderHTML: ({ node }) => ['time', { class: 'day', datetime: node.attrs['day'] }, shortDay(node.attrs['day'])],
  renderText: ({ node }) => shortDay(node.attrs['day']),
  renderMarkdown: (node) => node.attrs?.['day'] ?? '',
});
const State = Node.create({
  name: 'state',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ text: { default: 'Busy', rendered: false, parseHTML: (element) => element.textContent }, tone: { default: 'blue', rendered: false, parseHTML: among(TONES) } }),
  parseHTML: () => [{ tag: 'span.state' }],
  renderHTML: ({ node }) => ['span', { class: `state ${node.attrs['tone']}` }, node.attrs['text']],
  renderText: ({ node }) => node.attrs['text'],
  renderMarkdown: (node) => `**${node.attrs?.['text']}**`,
});

/** The words a remark is about. Two remarks can be about the same words. */
const Remark = Mark.create({
  name: 'remark',
  excludes: '',
  inclusive: false,
  addAttributes: () => ({ id: { default: '', rendered: false, parseHTML: (element) => [...element.classList].find((own) => own.startsWith('r-'))?.slice(2) } }),
  parseHTML: () => [{ tag: 'span.remark' }],
  renderHTML: ({ mark, HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { class: `remark r-${mark.attrs['id']}` }), 0],
  renderMarkdown: (node, helpers) => helpers.renderChildren(node),
});

/** What a page can hold on top of the usual text. */
export const blocks = (draw: Draw = () => () => undefined): Extensions => [
  TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
  Details.configure({
    persist: true,
    HTMLAttributes: { class: 'fold' },
    renderToggleButton: ({ element, isOpen }) => {
      element.setAttribute('aria-label', isOpen ? 'Fold' : 'Unfold');
      element.setAttribute('aria-expanded', String(isOpen));
    },
  }),
  DetailsSummary,
  DetailsContent,
  Panel,
  Columns,
  Column,
  Live.configure({ draw }),
  PageLink,
  Day,
  State,
  Remark,
  Moves,
];

/** The whole block at a place, right under the page: where it begins and ends. */
export interface Block {
  readonly at: number;
  readonly from: number;
  readonly to: number;
}
export function blockAt({ state: { doc } }: Editor, place: number): Block | null {
  const at = doc.resolve(Math.min(place, doc.content.size)).index(0);
  const node = doc.maybeChild(at);
  if (!node) return null;
  let from = 0;
  doc.forEach((_, offset, index) => void (index === at && (from = offset)));
  return { at, from, to: from + node.nodeSize };
}
/** Puts the block one place up or down, with the caret in it. */
export function moveBlock(editor: Editor, by: -1 | 1): boolean {
  const { state, view } = editor;
  const own = blockAt(editor, state.selection.from);
  const other = own && state.doc.maybeChild(own.at + by);
  if (!own || !other) return true;
  const to = own.from + by * other.nodeSize;
  const caret = state.selection.from - own.from;
  const tr = state.tr.delete(own.from, own.to).insert(to, state.doc.child(own.at));
  view.dispatch(tr.setSelection(state.selection instanceof NodeSelection ? NodeSelection.create(tr.doc, to + caret) : TextSelection.near(tr.doc.resolve(to + caret))).scrollIntoView());
  return true;
}
const Moves = Extension.create({ name: 'moves', priority: 1000, addKeyboardShortcuts: () => ({ 'Alt-ArrowUp': ({ editor }) => moveBlock(editor, -1), 'Alt-ArrowDown': ({ editor }) => moveBlock(editor, 1) }) });

const words = (text: string) => ({ type: 'paragraph', ...(text ? { content: [{ type: 'text', text }] } : {}) });
/** Puts a block where the caret is, in place of an empty line. */
export const insert = (editor: Editor, content: object): void => void editor.chain().focus().insertContent(content).run();
export const panelOf = (kind: PanelKind) => ({ type: 'panel', attrs: { kind }, content: [words('')] });
export const COLUMNS = { type: 'columns', content: [{ type: 'column', content: [words('')] }, { type: 'column', content: [words('')] }] };
