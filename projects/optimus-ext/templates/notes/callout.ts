import { InputRule, type JSONContent, Node, type NodeViewRenderer } from '@tiptap/core';
import { calloutKind } from './callout-kinds';

export interface CalloutAttrs {
  readonly kind: string;
  readonly title: string;
  /** `-` begins folded, `+` can be folded, `''` always shows. */
  readonly fold: '' | '+' | '-';
}
const HEAD = /^ {0,3}> ?\[!([\w-]+)\]([+-]?)[ \t]*([^\n]*)(?:\n|$)/;
const LINE = /^ {0,3}> ?([^\n]*)(?:\n|$)/;

/** Puts the sign of a quote before each line. */
const quoted = (text: string): string => text.split('\n').map((line) => (line.trim() ? `> ${line}` : '>')).join('\n');

/** A box with a kind and a title, `> [!tip] Use a warm knife`, with anything in it. */
export const Callout = Node.create<{ view: NodeViewRenderer | null }>({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  // Before the quote, which begins with the same sign.
  priority: 200,
  addOptions: () => ({ view: null }),
  addAttributes: () => ({ kind: { default: 'note', rendered: false }, title: { default: '', rendered: false }, fold: { default: '', rendered: false } }),
  parseHTML: () => [{ tag: 'div.note-callout' }],
  renderHTML({ node }) {
    const { kind, title, fold } = node.attrs as CalloutAttrs;
    const own = calloutKind(kind);
    const head = [['i', { class: own.icon }], ['span', title || own.name]] as const;
    const look = `note-callout hue-${own.hue}`;
    if (!fold) return ['div', { class: look }, ['p', { class: 'note-callout-head' }, ...head], ['div', { class: 'note-callout-body' }, 0]];
    return ['details', { class: look, ...(fold === '+' ? { open: '' } : {}) }, ['summary', { class: 'note-callout-head' }, ...head], ['div', { class: 'note-callout-body' }, 0]];
  },

  markdownTokenizer: {
    name: 'callout',
    level: 'block',
    start: (source) => source.search(/^ {0,3}> ?\[![\w-]+\]/m),
    tokenize(source, _tokens, lexer) {
      const head = HEAD.exec(source);
      if (!head) return undefined;
      let raw = head[0];
      const lines: string[] = [];
      for (let line = LINE.exec(source.slice(raw.length)); line; line = LINE.exec(source.slice(raw.length))) {
        raw += line[0];
        lines.push(line[1]);
        if (raw.length >= source.length) break;
      }
      return { type: 'callout', raw, kind: head[1], fold: head[2], title: head[3].trim(), tokens: lexer.blockTokens(lines.join('\n')) };
    },
  },
  parseMarkdown({ kind, title, fold, tokens }, helpers) {
    const inside = helpers.parseChildren(tokens ?? []);
    return helpers.createNode('callout', { kind, title, fold }, inside.length ? inside : [helpers.createNode('paragraph')]);
  },
  renderMarkdown(node: JSONContent, helpers) {
    const { kind, title, fold } = node.attrs as CalloutAttrs;
    const inside = helpers.renderChildren(node.content ?? [], '\n\n').trim();
    return `> [!${kind}]${fold}${title ? ` ${title}` : ''}${inside ? `\n${quoted(inside)}` : ''}`;
  },

  addNodeView() {
    return this.options.view;
  },
  addInputRules() {
    return [
      // `[!tip] ` in a quote, or at the start of a line.
      new InputRule({
        find: /^\[!([\w-]+)\]([+-]?)\s$/,
        handler: ({ range, match, chain, state }) => {
          const quote = state.doc.resolve(range.from).node(-1)?.type.name === 'blockquote';
          const next = chain().deleteRange(range);
          (quote ? next.lift('blockquote') : next).wrapIn(this.name, { kind: match[1].toLowerCase(), fold: match[2] }).run();
        },
      }),
    ];
  },
});
