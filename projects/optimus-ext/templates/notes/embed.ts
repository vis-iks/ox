import { Node, type NodeViewRenderer } from '@tiptap/core';
import { type LinkParts, linkHref, linkLabel, readLink, writeLink } from './link-text';

/** `![[Lines of Zwaluw.svg|300]]` on a line of its own: a picture, or another note in this one. */
export const Embed = Node.create<{ view: NodeViewRenderer | null }>({
  name: 'embed',
  group: 'block',
  atom: true,
  draggable: true,
  priority: 200,
  addOptions: () => ({ view: null }),
  addAttributes: () => ({ target: { default: '', rendered: false }, heading: { default: '', rendered: false }, alias: { default: '', rendered: false }, embed: { default: true, rendered: false } }),
  parseHTML: () => [{ tag: 'p.note-embed', getAttrs: (element) => readLink(element.getAttribute('data-link') ?? '') ?? false }],
  // Inside a list or a quote it is a link; elsewhere the page draws it.
  renderHTML: ({ node }) => ['p', { class: 'note-embed', 'data-link': writeLink(node.attrs as LinkParts) }, ['a', { class: 'note-link', href: linkHref(node.attrs as LinkParts) }, linkLabel(node.attrs as LinkParts)]],
  renderText: ({ node }) => linkLabel(node.attrs as LinkParts),
  markdownTokenizer: {
    name: 'embed',
    level: 'block',
    start: (source) => source.search(/^!\[\[[^[\]\n]+\]\][ \t]*$/m),
    tokenize(source) {
      const [raw] = /^!\[\[[^[\]\n]+\]\][ \t]*(?:\n|$)/.exec(source) ?? [];
      const link = raw && readLink(raw);
      return link ? { type: 'embed', ...link, raw } : undefined;
    },
  },
  parseMarkdown: ({ target, heading, alias }, helpers) => helpers.createNode('embed', { target, heading, alias, embed: true }),
  renderMarkdown: ({ attrs }) => writeLink(attrs as LinkParts),
  addNodeView() {
    return this.options.view;
  },
});
