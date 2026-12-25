import { Component, ElementRef, Injector, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import type { Editor } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { Selection } from '@tiptap/pm/state';
import { TrailingNode } from '@tiptap/extensions';
import { OxRichText, OxRichTextToolbar, type RichTextTrigger } from 'optimus-ext/rich-text';
import { blockTrigger } from './blocks';
import type { Writer } from './desk';
import { Follow, type Rested } from './follow';
import { Inserts } from './inserts';
import { KeptText } from './kept-text';
import { SmallHeadings, TaskInList, noteLanguage } from './language';
import { type LinkChoice, linkChoices } from './link-choices';
import { linkSuggest } from './link-suggest';
import { Links } from './links';
import type { VaultFile } from './model';
import { noteClipboard, selectedMarkdown } from './note-keys';
import { calloutView, embedView } from './note-views';
import { Options } from './options';
import { splitNote } from './properties';
import { SuggestList } from './suggest-list';
import { TableBar } from './table-bar';
import { Vault } from './vault';

/**
 * Writes in a note with its layout shown. The note itself stays Markdown: the blocks that nobody touched keep
 * their own letters, and a change from elsewhere (a link that was renamed, a task ticked in another tab) comes in
 * without moving the caret.
 */
@Component({
  selector: 'ox-notes-write',
  imports: [Follow, OxRichText, OxRichTextToolbar, SuggestList, TableBar],
  template: `
    <div class="note-text" [oxNotesFollow]="file().id" (onRest)="onRest.emit($event)">
      <ox-rich-text bare [ariaLabel]="'Text of ' + file().name" placeholder="Write, type / for more or [[ to link a note" [limit]="12" [extensions]="extensions" [triggers]="triggers()" (onReady)="ready($event)" (onChange)="keep()" (onSubmit)="tickHere()" (onFiles)="inserts.files($event, file(), editor()!)">
        @if (options.bar()) { <ox-rich-text-toolbar /> }
      </ox-rich-text>
    </div>
    <ox-notes-table-bar [editor]="editor()" />
    <ox-notes-suggest />
  `,
  styles: `
    :host { position: relative; display: block; min-width: 0; }
    ox-rich-text-toolbar { position: sticky; top: 0; z-index: 2; margin-block-end: 0.75rem; background: var(--p-content-background); }
  `,
})
export class NoteWrite {
  protected readonly options = inject(Options);
  protected readonly inserts = inject(Inserts);
  private readonly links = inject(Links);
  private readonly vault = inject(Vault);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly file = input.required<VaultFile>();
  readonly onRest = output<Rested>();
  /** The text is on the page. */
  readonly onDrawn = output<void>();

  protected readonly editor = signal<Editor | null>(null);
  private readonly list = viewChild.required(SuggestList);
  private readonly kept = new KeptText(this.links.manager);
  /** The body as the editor has it, so a change from elsewhere can be told from its own. */
  private readonly body = signal('');

  protected readonly extensions = [
    ...noteLanguage({ exists: (target) => !!this.links.find(target), callout: calloutView(this.injector), embed: embedView(this.injector, () => this.file().id) }),
    SmallHeadings,
    TaskInList,
    TrailingNode,
    noteClipboard(() => this.links.manager),
    linkSuggest({ choices: (typed, embed) => this.choices(typed, embed), show: (props) => this.list().show(props), key: (event) => this.list().key(event) }),
  ];
  private readonly blocks = blockTrigger(this.inserts.all);
  protected readonly triggers = computed<readonly RichTextTrigger[]>(() => [this.blocks, { char: '#', asText: true, limit: 8, options: [...this.links.tags()].map(([name, many]) => ({ value: `#${name}`, label: `#${name}`, description: String(many) })) }]);

  /** What the commands can do with this text. */
  readonly writer: Writer = {
    editor: this.editor,
    insert: (markdown: string) => {
      const editor = this.editor();
      const { content = [] } = this.links.manager.parse(markdown);
      const inline = content.length === 1 && content[0].type === 'paragraph';
      editor?.chain().focus().insertContent(inline ? (content[0].content ?? []) : content).run();
    },
    selected: () => (this.editor() ? selectedMarkdown(this.editor()!, this.links.manager) : ''),
    focus: () => void this.editor()?.commands.focus('start', { scrollIntoView: false }),
  };

  constructor() {
    effect(() => {
      const { text } = this.file();
      if (this.editor()) untracked(() => this.take(splitNote(text).body));
    });
    // A note that is made or renamed makes links whole: the colours are looked at again.
    effect(() => {
      this.links.missing();
      const editor = this.editor();
      if (editor) untracked(() => editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false)));
    });
  }

  protected ready(field: OxRichText): void {
    const editor = field.editor()!;
    this.body.set(splitNote(this.file().text).body);
    editor.chain().setMeta('addToHistory', false).setContent(this.kept.parse(this.body()), { emitUpdate: false }).command(({ tr }) => !!tr.setSelection(Selection.atStart(tr.doc))).run();
    this.kept.remember(editor.state.doc);
    this.editor.set(editor);
    this.onDrawn.emit();
  }

  /** Somebody typed: the note gets the new text, and its properties stay as they are. */
  protected keep(): void {
    const editor = this.editor();
    if (!editor) return;
    const { front, body } = splitNote(this.file().text);
    const next = editor.isEmpty ? '' : this.kept.write(editor.state.doc);
    if (next.trimEnd() === body.trimEnd()) return;
    this.body.set(next);
    this.vault.write(this.file().id, front && !front.endsWith('\n') ? `${front}\n\n${next}` : front + next);
  }
  /** Puts only what is different in the editor, so the caret and the scroll stay. */
  private take(body: string): void {
    const editor = this.editor()!;
    if (body === this.body()) return;
    this.body.set(body);
    const next = Node.fromJSON(editor.schema, this.kept.parse(body));
    const from = editor.state.doc.content.findDiffStart(next.content);
    if (from !== null) {
      let { a, b } = editor.state.doc.content.findDiffEnd(next.content)!;
      const overlap = from - Math.min(a, b);
      if (overlap > 0) {
        a += overlap;
        b += overlap;
      }
      editor.view.dispatch(editor.state.tr.replace(from, a, next.slice(from, b)).setMeta('addToHistory', false).setMeta('preventUpdate', true));
    }
    this.kept.remember(editor.state.doc);
  }

  /** Ctrl with Enter ticks the task the caret is in, or makes one of the line. */
  protected tickHere(): void {
    const editor = this.editor();
    if (editor?.isActive('taskItem')) editor.commands.updateAttributes('taskItem', { checked: !editor.getAttributes('taskItem')['checked'] });
    else editor?.commands.toggleTaskList();
  }
  private choices(typed: string, embed: boolean): readonly LinkChoice[] {
    return untracked(() =>
      linkChoices(typed, embed, {
        files: this.vault.files(),
        missing: [...this.links.missing().keys()],
        facts: (file) => this.links.facts(file),
        name: (file) => this.links.shortest(file),
        find: (target) => this.vault.file(this.links.find(target)),
        here: this.file(),
      }),
    );
  }
  /** The caret goes to the end. */
  toEnd(): void {
    this.editor()?.commands.focus('end');
  }
  /** The elements of its blocks, from the top. */
  blockElements(): readonly Element[] {
    return [...(this.element.querySelector('.ProseMirror')?.children ?? [])];
  }
}
