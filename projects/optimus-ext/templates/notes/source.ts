import { Component, ElementRef, effect, inject, input, output, untracked, viewChild } from '@angular/core';
import type { Writer } from './desk';
import type { VaultFile } from './model';
import { Options } from './options';
import { Vault } from './vault';

/** The Markdown of a note itself, with its properties: plain text, for who likes that. */
@Component({
  selector: 'ox-notes-source',
  template: `<div class="grow" [attr.data-text]="file().text + ' '"><textarea #field spellcheck="false" [attr.aria-label]="'Markdown of ' + file().name" (input)="vault.write(file().id, field.value)" (keydown.tab)="indent($event)"></textarea></div>`,
  styles: `
    :host { display: block; min-width: 0; }
    .grow { display: grid; grid-template-columns: minmax(0, 1fr); min-height: 60vh; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: calc(var(--note-size, 1rem) * 0.9); line-height: 1.65; }
    .grow::after { visibility: hidden; content: attr(data-text); }
    .grow::after, textarea { grid-area: 1 / 1; box-sizing: border-box; width: 100%; min-width: 0; margin: 0; padding: 0; border: 0 none; font: inherit; tab-size: 2; white-space: pre-wrap; overflow-wrap: anywhere; }
    textarea { outline: 0 none; background: transparent; color: inherit; resize: none; overflow: hidden; }
  `,
})
export class NoteSource {
  protected readonly vault = inject(Vault);
  protected readonly options = inject(Options);
  readonly file = input.required<VaultFile>();
  readonly onDrawn = output<void>();
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  readonly writer: Writer = {
    editor: () => null,
    insert: (markdown: string) => this.put(markdown),
    selected: () => {
      const { value, selectionStart, selectionEnd } = this.field().nativeElement;
      return value.slice(selectionStart, selectionEnd);
    },
    focus: () => this.field().nativeElement.focus({ preventScroll: true }),
  };

  constructor() {
    effect(() => {
      const { text } = this.file();
      const field = this.field().nativeElement;
      // Set anew only when it came from elsewhere: that would move the caret to the end.
      if (field.value !== text) field.value = text;
    });
    effect(() => {
      this.field();
      untracked(() => this.onDrawn.emit());
    });
  }
  protected put(text: string): void {
    const field = this.field().nativeElement;
    field.focus();
    field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end');
    this.vault.write(this.file().id, field.value);
  }
  /** Tab moves on, unless the caret is in a list: there it makes the line a part of the one above. */
  protected indent(event: Event): void {
    const field = this.field().nativeElement;
    const start = field.value.lastIndexOf('\n', field.selectionStart - 1) + 1;
    const line = field.value.slice(start).split('\n', 1)[0];
    if (!/^\s*([-*+]|\d+\.) /.test(line)) return;
    event.preventDefault();
    const back = (event as KeyboardEvent).shiftKey;
    if (back && !line.startsWith('  ')) return;
    const at = field.selectionStart + (back ? -2 : 2);
    field.setRangeText(back ? line.slice(2) : `  ${line}`, start, start + line.length);
    field.setSelectionRange(at, at);
    this.vault.write(this.file().id, field.value);
  }
}
