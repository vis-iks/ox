import { type Editor, Extension } from '@tiptap/core';
import type { MarkdownManager } from '@tiptap/markdown';
import { Fragment, Slice } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';

/** Copies as Markdown, reads what is pasted as Markdown, and draws headings of every level: `ox-rich-text` itself has three. */
export const noteClipboard = (manager: () => MarkdownManager): Extension =>
  Extension.create({
    name: 'noteClipboard',
    addProseMirrorPlugins() {
      const { schema } = this.editor;
      return [
        new Plugin({
          props: {
            nodeViews: {
              heading: (node) => {
                const dom = document.createElement(`h${node.attrs['level']}`);
                return { dom, contentDOM: dom, update: (next) => next.type === node.type && next.attrs['level'] === node.attrs['level'] };
              },
            },
            clipboardTextSerializer: ({ content }) => {
              // Words in one line stay plain; only blocks need their signs.
              const blocks = content.firstChild?.isInline ? [{ type: 'paragraph', content: content.toJSON() }] : content.toJSON();
              return manager().serialize({ type: 'doc', content: blocks }).trim();
            },
            clipboardTextParser: (text, _context, plain) => {
              if (plain) return undefined as unknown as Slice;
              const { content = [] } = manager().parse(text.replace(/\r\n?/g, '\n'));
              const blocks = Fragment.fromJSON(schema, content);
              // One line goes into the line where the caret is.
              return Slice.maxOpen(blocks);
            },
          },
        }),
      ];
    },
  });

/** What is selected, as Markdown. */
export function selectedMarkdown(editor: Editor, manager: MarkdownManager): string {
  const { content } = editor.state.selection.content();
  return content.size ? manager.serialize({ type: 'doc', content: content.toJSON() }).trim() : '';
}
