import { Component, computed, forwardRef, inject, input, output } from '@angular/core';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { EmbedBox } from './embed-box';
import { tickTask } from './facts';
import { Follow, type Rested } from './follow';
import { Links } from './links';
import type { VaultFile } from './model';
import { Reading, sectionOf } from './reading';
import { Vault } from './vault';

/** A note to read, or one part of it. Its tasks can be ticked, and what it embeds shows in it. */
@Component({
  selector: 'ox-notes-text',
  imports: [Follow, OxRichTextView, forwardRef(() => EmbedBox)],
  template: `
    <div class="note-text" [oxNotesFollow]="file()?.id ?? ''" (onRest)="onRest.emit($event)">
      @for (part of parts(); track $index) {
        @if (part.kind === 'html') { <ox-rich-text-view [html]="part.html" [checkable]="!!file()" (onTask)="tick(part.tasks + $event.index, $event.checked)" /> }
        @else { <ox-notes-embed [link]="part.link" [from]="file()?.id ?? ''" [depth]="depth()" /> }
      }
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .note-text { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.875em; }
    .note-text > ox-rich-text-view:empty { display: none; }
  `,
})
export class NoteText {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly reading = inject(Reading);
  /** The note; or give only `markdown`, for a card on a canvas. */
  readonly file = input<VaultFile>();
  readonly markdown = input('');
  readonly heading = input('');
  /** How deep this is in other notes: at three it stops, for two that embed each other. */
  readonly depth = input(0);
  readonly onRest = output<Rested>();

  private readonly part = computed(() => {
    const file = this.file();
    if (!file) return null;
    const facts = this.links.facts(file);
    return { facts, range: sectionOf(facts, this.heading()) };
  });
  protected readonly parts = computed(() => {
    const part = this.part();
    if (!part) return this.reading.parts(this.markdown());
    return part.range ? this.reading.parts(part.facts.lines.slice(part.range.from, part.range.to).join('\n')) : [];
  });

  protected tick(index: number, done: boolean): void {
    const [file, part] = [this.file(), this.part()];
    if (!file || !part?.range) return;
    const { from, to } = part.range;
    const task = part.facts.tasks.filter(({ line }) => line >= from && line < to)[index];
    if (task) this.vault.write(file.id, tickTask(file.text, task.line, done));
  }
}
