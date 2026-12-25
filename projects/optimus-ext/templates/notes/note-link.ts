import { type ChainedCommands, InputRule, Node, type Range } from '@tiptap/core';
import type { Node as Doc } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { type LinkParts, linkHref, linkLabel, readLink, tagsIn, writeLink } from './link-text';

export interface NoteLinkOptions {
  /** Whether there is a file with that name; a link to nothing looks different. */
  exists(target: string): boolean;
}

/** Puts a link where it was typed. `![[…]]` alone on its line shows what it names; in a sentence it is a link. */
export function putLink(chain: ChainedCommands, doc: Doc, range: Range, link: LinkParts): void {
  const $from = doc.resolve(range.from);
  const alone = link.embed && $from.parent.type.name === 'paragraph' && $from.parentOffset === 0 && range.to === $from.end();
  if (!alone) return void chain.insertContentAt(range, { type: 'noteLink', attrs: link }).run();
  const last = $from.depth === 1 && $from.index(0) === doc.childCount - 1;
  chain.insertContentAt({ from: $from.before(), to: $from.after() }, [{ type: 'embed', attrs: link }, ...(last ? [{ type: 'paragraph' }] : [])]).run();
}

/** `[[Zwaluw|the boat]]` in a line, for `@tiptap/markdown` and the editor. */
export const NoteLink = Node.create<NoteLinkOptions>({
  name: 'noteLink',
  group: 'inline',
  inline: true,
  atom: true,
  addOptions: () => ({ exists: () => true }),
  addAttributes: () => ({ target: { default: '', rendered: false }, heading: { default: '', rendered: false }, alias: { default: '', rendered: false }, embed: { default: false, rendered: false } }),
  parseHTML: () => [{ tag: 'a.note-link', getAttrs: (element) => readLink(element.getAttribute('data-link') ?? '') ?? false }],
  renderHTML({ node }) {
    const parts = node.attrs as LinkParts;
    const missing = parts.target && !this.options.exists(parts.target);
    return ['a', { class: missing ? 'note-link missing' : 'note-link', href: linkHref(parts), 'data-link': writeLink(parts) }, linkLabel(parts)];
  },
  renderText: ({ node }) => linkLabel(node.attrs as LinkParts),

  markdownTokenizer: {
    name: 'noteLink',
    level: 'inline',
    start: (source) => source.search(/!?\[\[/),
    tokenize(source) {
      const link = readLink(source);
      return link ? { type: 'noteLink', ...link } : undefined;
    },
  },
  parseMarkdown: ({ target, heading, alias, embed }, helpers) => helpers.createNode('noteLink', { target, heading, alias, embed }),
  renderMarkdown: ({ attrs }) => writeLink(attrs as LinkParts),

  addInputRules() {
    return [
      new InputRule({
        find: /!?\[\[[^[\]\n]+\]\]$/,
        handler: ({ state, range, match, chain }) => {
          const link = readLink(match[0]);
          if (link) putLink(chain(), state.doc, range, link);
        },
      }),
    ];
  },
  addKeyboardShortcuts() {
    return {
      // Backspace opens the link again, to change it: the brackets come back, and with them the suggestions.
      Backspace: () => {
        const { selection } = this.editor.state;
        const before = selection.$from.nodeBefore;
        if (!selection.empty || before?.type !== this.type) return false;
        const range = { from: selection.from - before.nodeSize, to: selection.from };
        return this.editor.chain().insertContentAt(range, { type: 'text', text: writeLink(before.attrs as LinkParts).slice(0, -2) }, { applyInputRules: false }).run();
      },
    };
  },
  addProseMirrorPlugins() {
    const { exists } = this.options;
    return [
      // A link to nothing, and the tags: they are only words with a colour, so they can be typed like any other word.
      new Plugin({
        props: {
          decorations(state) {
            const marks: Decoration[] = [];
            state.doc.descendants((node, at, parent) => {
              if (node.type.name === 'noteLink') marks.push(Decoration.node(at, at + node.nodeSize, { class: node.attrs['target'] && !exists(node.attrs['target']) ? 'missing' : 'known' }));
              if (!node.isText || parent?.type.spec.code || node.marks.some(({ type }) => type.spec.code)) return;
              for (const tag of tagsIn(node.text!)) marks.push(Decoration.inline(at + tag.at, at + tag.at + tag.name.length + 1, { class: 'note-tag', 'data-tag': tag.name }));
            });
            return DecorationSet.create(state.doc, marks);
          },
        },
      }),
    ];
  },
});
