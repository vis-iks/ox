import type { ChainedCommands, Editor } from '@tiptap/core';
import type { RichTextOption, RichTextTrigger } from 'optimus-ext/rich-text';
import { CALLOUTS } from './callout-kinds';

export interface Block {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly group: string;
  /** Other words people type for it. */
  readonly words?: string;
  run(chain: ChainedCommands): ChainedCommands;
}
const heading = (level: 1 | 2 | 3): Block => ({ id: `heading-${level}`, name: `Heading ${level}`, icon: 'pi pi-hashtag', group: 'Text', words: `h${level} title`, run: (chain) => chain.toggleHeading({ level }) });
/** What the menu after `/` puts in, and the commands with the same names. */
export const BLOCKS: readonly Block[] = [
  heading(1), heading(2), heading(3),
  { id: 'bullets', name: 'List', icon: 'pi pi-list', group: 'Lists', words: 'bullets', run: (chain) => chain.toggleBulletList() },
  { id: 'numbers', name: 'Numbered list', icon: 'pi pi-sort-numeric-down', group: 'Lists', words: 'ordered', run: (chain) => chain.toggleOrderedList() },
  { id: 'tasks', name: 'Tasks', icon: 'pi pi-check-square', group: 'Lists', words: 'todo checkbox', run: (chain) => chain.toggleTaskList() },
  { id: 'callout', name: 'Callout', icon: 'pi pi-info-circle', group: 'Blocks', words: 'box tip warning', run: (chain) => chain.wrapIn('callout', { kind: 'note' }) },
  { id: 'quote', name: 'Quote', icon: 'pi pi-comment', group: 'Blocks', run: (chain) => chain.toggleBlockquote() },
  { id: 'table', name: 'Table', icon: 'pi pi-table', group: 'Blocks', run: (chain) => chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }) },
  { id: 'code', name: 'Code', icon: 'pi pi-code', group: 'Blocks', words: 'block', run: (chain) => chain.toggleCodeBlock() },
  { id: 'rule', name: 'Line', icon: 'pi pi-minus', group: 'Blocks', words: 'rule divider', run: (chain) => chain.setHorizontalRule() },
];
/** What comes in at the caret and is not a block: the page knows how. */
export interface Insert {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  run(editor: Editor): void;
}

/** The menu after `/`. */
export function blockTrigger(inserts: readonly Insert[]): RichTextTrigger {
  const options: RichTextOption[] = [
    ...BLOCKS.map(({ id, name, icon, group, words }) => ({ value: `${id} ${words ?? ''}`, label: name, icon, group })),
    ...inserts.map(({ id, name, icon }) => ({ value: id, label: name, icon, group: 'Put in' })),
    ...CALLOUTS.slice(1).map(({ id, name, icon }) => ({ value: `callout-${id}`, label: `${name} callout`, icon, group: 'Callouts' })),
  ];
  return {
    char: '/',
    limit: 40,
    options,
    // The words are in the value, so typing one of them finds it too.
    run({ value: words }, editor) {
      const [value] = words.split(' ');
      const insert = inserts.find(({ id }) => id === value);
      if (insert) insert.run(editor);
      else if (value.startsWith('callout-')) editor.chain().focus().wrapIn('callout', { kind: value.slice(8) }).run();
      else BLOCKS.find(({ id }) => id === value)?.run(editor.chain().focus()).run();
    },
  };
}
