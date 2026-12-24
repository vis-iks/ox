import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { splitLines } from 'optimus-ext/diff';
import { isRichTextEmpty } from 'optimus-ext/rich-text';
import { Code } from './code';
import { Editor } from './editor';
import { LOOK } from './look';
import type { Anchor } from './model';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { Topics } from './topics';

/** Writes a comment under a line, with a better version of that line if you like. */
@Component({
  selector: 'ox-code-host-line-comment',
  imports: [Button, Editor, FormsModule, Textarea],
  template: `
    <div class="box">
      @if (better() !== null) {
        <div class="field"><label for="better">The line should be</label><textarea pTextarea id="better" rows="2" spellcheck="false" [ngModel]="better()" (ngModelChange)="better.set($event)"></textarea></div>
      }
      <ox-code-host-editor #editor low closable focused [optional]="better() !== null" send="Add to review" [key]="key()" label="Comment on this line" placeholder="What do you think of this line?" (changed)="html.set($event)" (sent)="send($event, true)" (left)="left.emit()">
        @if (anchor().side === 'new') {
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-file-edit" [label]="better() === null ? 'Suggest a change' : 'No suggestion'" (onClick)="better.set(better() === null ? line() : null)" />
        }
        <p-button oxEnd size="small" severity="secondary" [outlined]="true" label="Comment now" [disabled]="isEmpty() && better() === null" (onClick)="now(editor)" />
      </ox-code-host-editor>
    </div>
  `,
  styles: [LOOK, `:host { display: block; } .box { display: grid; gap: 0.75rem; padding: 0.75rem; background: var(--p-content-background); } textarea { width: 100%; font: 0.8125rem/1.6 ui-monospace, monospace; }`],
})
export class LineComment {
  private readonly pulls = inject(Pulls);
  private readonly topics = inject(Topics);
  private readonly code = inject(Code);
  private readonly repo = inject(Repo);
  readonly number = input.required<number>();
  readonly path = input.required<string>();
  readonly anchor = input.required<Anchor>();
  readonly left = output<void>();
  protected readonly better = signal<string | null>(null);
  protected readonly key = computed(() => `line-${this.number()}-${this.path()}-${this.anchor().side}-${this.anchor().line}`);
  protected readonly html = signal('');
  protected readonly isEmpty = computed(() => isRichTextEmpty(this.html() || (this.repo.drafts.get(this.key()) ?? '')));
  protected readonly line = computed(() => splitLines(this.code.filesOf(this.topics.get(this.number())!.change!.from).get(this.path()) ?? '')[this.anchor().line - 1] ?? '');

  protected send(html: string, pending: boolean): void {
    const { side, line } = this.anchor();
    this.pulls.thread(this.number(), this.path(), { side, line }, html, pending, this.better() ?? undefined);
    this.left.emit();
  }
  protected now(editor: Editor): void {
    const html = editor.html();
    editor.clear();
    this.send(html, false);
  }
}
