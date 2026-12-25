import { Extension, type Extensions, InputRule, Mark, type NodeViewRenderer, textblockTypeInputRule, getSchema } from '@tiptap/core';
import { Image } from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Markdown, MarkdownManager } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { Callout } from './callout';
import { Embed } from './embed';
import { Highlight } from './highlight';
import { NoteLink } from './note-link';
import { NOTE_TABLES } from './tables';

/** What the page tells the language of its notes. */
export interface LanguageSetup {
  exists(target: string): boolean;
  /** How the editor draws a callout and an embed; without them they are plain HTML. */
  readonly callout?: NodeViewRenderer;
  readonly embed?: NodeViewRenderer;
}

/** What Obsidian adds to Markdown, on top of what `ox-rich-text` has: links between notes, embeds, callouts, highlights and tables. */
export function noteLanguage(setup: LanguageSetup): Extensions {
  return [
    // A single new line is a new line, as in Obsidian.
    Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
    ...NOTE_TABLES,
    NoteLink.configure({ exists: setup.exists }),
    Highlight,
    Callout.configure({ view: setup.callout ?? null }),
    Embed.configure({ view: setup.embed ?? null }),
  ];
}

/** A tag as a link. Only for reading: in the editor a tag is a word with a colour, so it can be changed letter by letter. */
const TagLink = Mark.create({
  name: 'tagLink',
  addAttributes: () => ({ href: { default: '' } }),
  renderHTML: ({ HTMLAttributes }) => ['a', { class: 'note-tag', ...HTMLAttributes }, 0],
});

/** The same language without an editor, to read notes with. The first four are what `ox-rich-text` has by itself. */
export function readingLanguage(setup: LanguageSetup): Extensions {
  return [
    StarterKit.configure({ link: { HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } } }),
    TaskList.configure({ HTMLAttributes: { class: 'ox-rich-text-tasks' } }),
    TaskItem.extend({
      addAttributes: () => ({ checked: { default: false, renderHTML: ({ checked }) => (checked ? { class: 'ox-rich-text-done' } : {}) } }),
      renderHTML: ({ HTMLAttributes }) => ['li', HTMLAttributes, 0],
    }).configure({ nested: true }),
    Image.configure({ allowBase64: true }),
    TagLink,
    ...noteLanguage(setup),
  ];
}

/** `ox-rich-text` stops at the third level of heading. A note goes on to the sixth. */
export const SmallHeadings = Extension.create({
  name: 'smallHeadings',
  addInputRules() {
    const heading = this.editor.schema.nodes['heading'];
    return [4, 5, 6].map((level) => textblockTypeInputRule({ find: new RegExp(`^(#{${level}})\\s$`), type: heading, getAttributes: { level } }));
  },
});

/** `[ ]` at the start of an item makes the list a list of tasks: `- ` was a list before the rest was typed. */
export const TaskInList = Extension.create({
  name: 'taskInList',
  priority: 200,
  addInputRules() {
    return [
      new InputRule({
        find: /^\[([ xX])\]\s$/,
        handler: ({ state, range, match, chain }) => {
          const $from = state.doc.resolve(range.from);
          if ($from.node(-1)?.type.name === 'listItem' && $from.index(-1) === 0) chain().deleteRange(range).toggleTaskList().updateAttributes('taskItem', { checked: match[1] !== ' ' }).run();
        },
      }),
    ];
  },
});

export const newManager = (setup: LanguageSetup): MarkdownManager => new MarkdownManager({ markedOptions: { gfm: true, breaks: true }, extensions: readingLanguage(setup) });
/** What may be in a note, to make a document of its text without an editor. */
export const newSchema = (setup: LanguageSetup): ReturnType<typeof getSchema> => getSchema(readingLanguage(setup));
