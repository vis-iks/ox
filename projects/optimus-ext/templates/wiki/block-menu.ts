import type { Editor } from '@tiptap/core';
import type { RichTextOption } from 'optimus-ext/rich-text';
import { COLUMNS, insert, panelOf } from './blocks';
import type { LiveKind, PanelKind } from './html';
import { LIVE } from './live-block';
import { today } from './words';

export const PANELS: readonly { readonly id: PanelKind; readonly name: string; readonly icon: string }[] = [
  { id: 'info', name: 'Good to know', icon: 'pi pi-info-circle' },
  { id: 'good', name: 'Do this', icon: 'pi pi-check-circle' },
  { id: 'care', name: 'Be careful', icon: 'pi pi-exclamation-triangle' },
  { id: 'stop', name: 'Never', icon: 'pi pi-ban' },
  { id: 'choice', name: 'Decision', icon: 'pi pi-flag' },
];
interface BlockOption extends RichTextOption {
  readonly run: (editor: Editor) => void;
}
const option = (group: string, value: string, label: string, icon: string, run: (editor: Editor) => void, description?: string): BlockOption => ({ group, value, label, icon: `pi pi-${icon}`, run, description });
const LIVES: readonly LiveKind[] = ['under', 'contents', 'tasks', 'labelled', 'latest'];

/** Everything you can put on a page. `/` shows it, and so does the plus in the bar and beside a block. */
export const BLOCKS: readonly BlockOption[] = [
  option('Text', 'text', 'Text', 'align-left', (editor) => editor.chain().focus().clearNodes().run()),
  option('Text', 'h2', 'Heading', 'hashtag', (editor) => editor.chain().focus().clearNodes().setHeading({ level: 2 }).run()),
  option('Text', 'h3', 'Small heading', 'hashtag', (editor) => editor.chain().focus().clearNodes().setHeading({ level: 3 }).run()),
  option('Text', 'list', 'List', 'list', (editor) => editor.chain().focus().toggleBulletList().run()),
  option('Text', 'steps', 'Steps', 'sort-numeric-down', (editor) => editor.chain().focus().toggleOrderedList().run(), 'Numbered'),
  option('Text', 'todo', 'Tasks', 'check-square', (editor) => editor.chain().focus().toggleTaskList().run(), 'Name a person and a day'),
  option('Text', 'quote', 'Quote', 'comment', (editor) => editor.chain().focus().toggleBlockquote().run()),
  option('Text', 'code', 'Code', 'code', (editor) => editor.chain().focus().toggleCodeBlock().run()),
  option('Blocks', 'table', 'Table', 'table', (editor) => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()),
  ...PANELS.map(({ id, name, icon }) => option('Blocks', id, name, icon.slice(6), (editor) => within(editor, panelOf(id)), 'Panel')),
  option('Blocks', 'columns', 'Two columns', 'objects-column', (editor) => within(editor, COLUMNS)),
  option('Blocks', 'fold', 'Fold', 'chevron-circle-down', (editor) => editor.chain().focus().setDetails().run(), 'Opens when you press it'),
  option('Blocks', 'line', 'Line', 'minus', (editor) => editor.chain().focus().setHorizontalRule().run()),
  option('In the text', 'state', 'Status', 'tag', (editor) => insert(editor, [{ type: 'state', attrs: { text: 'Busy', tone: 'blue' } }, { type: 'text', text: ' ' }])),
  option('In the text', 'day', 'Date', 'calendar', (editor) => insert(editor, [{ type: 'day', attrs: { day: today() } }, { type: 'text', text: ' ' }])),
  ...LIVES.map((id) => option('Fills itself', `live-${id}`, LIVE[id].name, LIVE[id].icon.slice(6), (editor) => insert(editor, { type: 'live', attrs: { kind: id, about: '' } }))),
];
/** Puts in a block that you write in, with the caret at its beginning. */
function within(editor: Editor, block: object): void {
  const from = editor.state.selection.from;
  insert(editor, block);
  // An empty line makes place for the block, otherwise it comes after the line.
  let place = -1;
  editor.state.doc.nodesBetween(Math.max(from - 2, 0), Math.min(from + 6, editor.state.doc.content.size), (node, at) => void (place < 0 && node.isTextblock && at >= from - 1 && !node.content.size && (place = at + 1)));
  if (place >= 0) editor.commands.setTextSelection(place);
}
export const blockRun = (option: RichTextOption, editor: Editor): void => BLOCKS.find(({ value }) => value === option.value)?.run(editor);
